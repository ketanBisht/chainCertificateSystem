import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SkillsOnChain } from "../target/types/skills_on_chain";
import idl from "../target/idl/skills_on_chain.json";
import { PublicKey, Keypair, SystemProgram } from "@solana/web3.js";
import { assert } from "chai";

describe("skills_on_chain", () => {
    // Configure the client to use devnet (or localnet with anchor test)
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    const programId = new PublicKey("HEZngZCfHiTb8LtvCpYorPVpFHUYWj78z4nkrVsJzQ4M");
    const program = new Program(idl as SkillsOnChain, provider);
    const admin = provider.wallet;

    // A fresh keypair to act as issuer
    const issuerKeypair = Keypair.generate();
    // A fresh keypair to act as credential recipient
    const userKeypair = Keypair.generate();

    const SKILL_ID = "test-skill-001";
    const METADATA_URI = "ipfs://QmTestCID1234";

    let adminStatePDA: PublicKey;
    let issuerStatePDA: PublicKey;
    let credentialPDA: PublicKey;

    before(async () => {
        // Derive PDAs
        [adminStatePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from("admin")],
            program.programId
        );
        [issuerStatePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from("issuer"), issuerKeypair.publicKey.toBuffer()],
            program.programId
        );
        [credentialPDA] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("credential"),
                userKeypair.publicKey.toBuffer(),
                Buffer.from(SKILL_ID, "utf8").slice(0, 32),
            ],
            program.programId
        );

        // Fund the issuer keypair (needed for devnet tests; localnet uses airdrop)
        try {
            // Devnet airdrops are often rate limited, so we also transfer from the admin (provider wallet)
            const transferIx = anchor.web3.SystemProgram.transfer({
                fromPubkey: provider.publicKey,
                toPubkey: issuerKeypair.publicKey,
                lamports: 0.1 * anchor.web3.LAMPORTS_PER_SOL, // 0.1 SOL is plenty for rent
            });
            const tx = new anchor.web3.Transaction().add(transferIx);
            await provider.sendAndConfirm(tx);
            console.log("Transferred 0.1 SOL to issuer for rent.");
        } catch (e: any) {
            console.warn("Failed to fund issuer, trying airdrop...", e.message);
            try {
                await provider.connection.requestAirdrop(
                    issuerKeypair.publicKey,
                    1 * anchor.web3.LAMPORTS_PER_SOL
                );
                await new Promise((r) => setTimeout(r, 2000));
            } catch {}
        }
    });

    // ─── Test 1: Initialize Admin ──────────────────────────────────────────────
    it("initializes admin state", async () => {
        try {
            await program.methods
                .initializeAdmin()
                .accounts({
                    adminState: adminStatePDA,
                    signer: admin.publicKey,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();
        } catch (e: any) {
            // If "already in use" it means admin is already initialized — that's fine on devnet
            if (!e.message?.includes("already in use")) throw e;
        }

        const adminState = await program.account.adminState.fetch(adminStatePDA);
        assert.ok(
            adminState.admin.equals(admin.publicKey),
            "Admin should be the signer's public key"
        );
    });

    // ─── Test 2: Register Issuer ───────────────────────────────────────────────
    it("registers an issuer", async () => {
        await program.methods
            .registerIssuer()
            .accounts({
                adminState: adminStatePDA,
                admin: admin.publicKey,
                issuer: issuerKeypair.publicKey,
                issuerState: issuerStatePDA,
                systemProgram: SystemProgram.programId,
            })
            .rpc();

        const issuerState = await program.account.issuerState.fetch(issuerStatePDA);
        assert.ok(
            issuerState.issuer.equals(issuerKeypair.publicKey),
            "Issuer public key should match"
        );
        assert.isTrue(issuerState.isActive, "Issuer should be active");
    });

    // ─── Test 3: Mint Credential (authorized issuer) ───────────────────────────
    it("mints a credential from authorized issuer", async () => {
        await program.methods
            .mintCredential(METADATA_URI, SKILL_ID, "Frontend")
            .accounts({
                signer: issuerKeypair.publicKey,
                issuerState: issuerStatePDA,
                user: userKeypair.publicKey,
                credential: credentialPDA,
                systemProgram: SystemProgram.programId,
            })
            .signers([issuerKeypair])
            .rpc();

        const credential = await program.account.credential.fetch(credentialPDA);
        assert.ok(
            credential.user.equals(userKeypair.publicKey),
            "Credential user should match recipient"
        );
        assert.ok(
            credential.issuer.equals(issuerKeypair.publicKey),
            "Credential issuer should match signer"
        );
        assert.equal(credential.skillId, SKILL_ID, "Skill ID should match");
        assert.equal(credential.metadataUri, METADATA_URI, "Metadata URI should match");
        assert.equal(credential.tag, "Frontend", "Tag should match");
        assert.isAbove(credential.issuedAt.toNumber(), 0, "issuedAt timestamp should be set");
    });

    // ─── Test 4: Unauthorized Mint Should Fail ─────────────────────────────────
    it("rejects credential minting from unauthorized issuer", async () => {
        const fakeIssuer = Keypair.generate();
        const [fakeIssuerStatePDA] = PublicKey.findProgramAddressSync(
            [Buffer.from("issuer"), fakeIssuer.publicKey.toBuffer()],
            program.programId
        );
        const [fakeCredPDA] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("credential"),
                userKeypair.publicKey.toBuffer(),
                Buffer.from("fake-skill", "utf8").slice(0, 32),
            ],
            program.programId
        );

        try {
            await program.methods
                .mintCredential("ipfs://fake", "fake-skill", "Fake")
                .accounts({
                    signer: fakeIssuer.publicKey,
                    issuerState: fakeIssuerStatePDA,
                    user: userKeypair.publicKey,
                    credential: fakeCredPDA,
                    systemProgram: SystemProgram.programId,
                })
                .signers([fakeIssuer])
                .rpc();

            // Should NOT reach here
            assert.fail("Expected transaction to fail for unauthorized issuer");
        } catch (e: any) {
            // Expect an anchor Error or AccountNotInitialized / UnauthorizedIssuer
            assert.ok(
                e.message?.includes("UnauthorizedIssuer") ||
                e.message?.includes("AccountNotInitialized") ||
                e.message?.includes("3012") || // anchor account not initialized error code
                e.message?.includes("Error"),
                `Expected an authorization error, got: ${e.message}`
            );
        }
    });

    // ─── Test 5: Revoke Issuer ─────────────────────────────────────────────────
    it("revokes an active issuer", async () => {
        // 1. Revoke the issuer we registered in Test 2
        await program.methods
            .revokeIssuer()
            .accounts({
                adminState: adminStatePDA,
                admin: admin.publicKey,
                issuer: issuerKeypair.publicKey,
                issuerState: issuerStatePDA,
            })
            // Admin must sign
            .rpc();

        // 2. Fetch the state to ensure isActive is false
        const issuerState = await program.account.issuerState.fetch(issuerStatePDA);
        assert.isFalse(issuerState.isActive, "Issuer should be marked inactive after revocation");

        // 3. Attempt to mint with the revoked issuer - it should fail
        const [credPDA2] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("credential"),
                userKeypair.publicKey.toBuffer(),
                Buffer.from("another-skill", "utf8").slice(0, 32),
            ],
            program.programId
        );

        try {
            await program.methods
                .mintCredential("ipfs://revoked", "another-skill", "Tag")
                .accounts({
                    signer: issuerKeypair.publicKey,
                    issuerState: issuerStatePDA,
                    user: userKeypair.publicKey,
                    credential: credPDA2,
                    systemProgram: SystemProgram.programId,
                })
                .signers([issuerKeypair])
                .rpc();

            // Should NOT reach here
            assert.fail("Expected transaction to fail for revoked issuer");
        } catch (e: any) {
            assert.ok(
                e.message?.includes("UnauthorizedIssuer") ||
                e.message?.includes("6004") || // Custom error code we set for UnauthorizedIssuer
                e.message?.includes("Error"),
                `Expected an authorization error, got: ${e.message}`
            );
        }
    });

    // ─── Test 6: Create Portfolio (restricted sharing) ─────────────────────────
    it("creates a portfolio with restricted skills and expiration", async () => {
        const employer = Keypair.generate().publicKey;
        const portfolioId = "my-resume-2024";
        const [portfolioPDA] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("portfolio"),
                admin.publicKey.toBuffer(),
                Buffer.from(portfolioId),
            ],
            program.programId
        );

        // Duration of 7 days (604800 seconds)
        const duration = new anchor.BN(604800);

        await program.methods
            .createPortfolio(portfolioId, employer, [credentialPDA], duration)
            .accounts({
                user: admin.publicKey,
                portfolio: portfolioPDA,
                systemProgram: SystemProgram.programId,
            })
            .rpc();

        const portfolio = await program.account.portfolio.fetch(portfolioPDA);
        assert.ok(portfolio.user.equals(admin.publicKey), "User should match");
        assert.ok(portfolio.employer.equals(employer), "Employer should match");
        assert.equal(portfolio.skills.length, 1, "Should have 1 skill");
        assert.ok(portfolio.skills[0].equals(credentialPDA), "Skill PDA should match");
        assert.isAbove(portfolio.expiresAt.toNumber(), portfolio.createdAt.toNumber(), "ExpiresAt should be after CreatedAt");
    });

    // ─── Test 7: Fail Portfolio with too many skills ──────────────────────────
    it("fails to create a portfolio with more than 10 skills", async () => {
        const employer = Keypair.generate().publicKey;
        const portfolioId = "too-many-skills";
        const [portfolioPDA] = PublicKey.findProgramAddressSync(
            [
                Buffer.from("portfolio"),
                admin.publicKey.toBuffer(),
                Buffer.from(portfolioId),
            ],
            program.programId
        );

        // Create a list of 11 fake credential keys
        const fakeSkills = Array(11).fill(0).map(() => Keypair.generate().publicKey);

        try {
            await program.methods
                .createPortfolio(portfolioId, employer, fakeSkills, new anchor.BN(3600))
                .accounts({
                    user: admin.publicKey,
                    portfolio: portfolioPDA,
                    systemProgram: SystemProgram.programId,
                })
                .rpc();
            assert.fail("Should have failed with TooManySkills");
        } catch (e: any) {
            assert.ok(
                e.message?.includes("TooManySkills") || e.message?.includes("6002"),
                `Expected TooManySkills error, got: ${e.message}`
            );
        }
    });
});
