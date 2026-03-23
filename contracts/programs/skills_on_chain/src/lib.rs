use anchor_lang::prelude::*;

declare_id!("HEZngZCfHiTb8LtvCpYorPVpFHUYWj78z4nkrVsJzQ4M");

#[program]
pub mod skills_on_chain {
    use super::*;

    pub fn initialize_admin(ctx: Context<InitializeAdmin>) -> Result<()> {
        let admin_state = &mut ctx.accounts.admin_state;
        admin_state.admin = ctx.accounts.signer.key();
        Ok(())
    }

    pub fn register_issuer(ctx: Context<RegisterIssuer>) -> Result<()> {
        let issuer_state = &mut ctx.accounts.issuer_state;
        issuer_state.issuer = ctx.accounts.issuer.key();
        issuer_state.is_active = true;
        Ok(())
    }

    pub fn revoke_issuer(ctx: Context<RevokeIssuer>) -> Result<()> {
        let issuer_state = &mut ctx.accounts.issuer_state;
        require!(issuer_state.is_active, ErrorCode::IssuerAlreadyRevoked);
        issuer_state.is_active = false;
        Ok(())
    }

    pub fn mint_credential(
        ctx: Context<MintCredential>,
        metadata_uri: String,
        skill_id: String,
    ) -> Result<()> {
        require!(ctx.accounts.issuer_state.is_active, ErrorCode::UnauthorizedIssuer);

        let credential = &mut ctx.accounts.credential;
        credential.user = ctx.accounts.user.key();
        credential.issuer = ctx.accounts.signer.key();
        credential.metadata_uri = metadata_uri;
        credential.skill_id = skill_id;
        credential.issued_at = Clock::get()?.unix_timestamp;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeAdmin<'info> {
    #[account(
        init,
        payer = signer,
        space = 8 + 32,
        seeds = [b"admin"],
        bump
    )]
    pub admin_state: Account<'info, AdminState>,
    #[account(mut)]
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RegisterIssuer<'info> {
    #[account(
        seeds = [b"admin"],
        bump,
        has_one = admin
    )]
    pub admin_state: Account<'info, AdminState>,
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: The public key of the new issuer
    pub issuer: UncheckedAccount<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + 32 + 1,
        seeds = [b"issuer", issuer.key().as_ref()],
        bump
    )]
    pub issuer_state: Account<'info, IssuerState>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RevokeIssuer<'info> {
    #[account(
        seeds = [b"admin"],
        bump,
        has_one = admin
    )]
    pub admin_state: Account<'info, AdminState>,
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: The public key of the issuer to revoke
    pub issuer: UncheckedAccount<'info>,
    #[account(
        mut,
        seeds = [b"issuer", issuer.key().as_ref()],
        bump
    )]
    pub issuer_state: Account<'info, IssuerState>,
}

#[derive(Accounts)]
#[instruction(metadata_uri: String, skill_id: String)]
pub struct MintCredential<'info> {
    #[account(mut)]
    pub signer: Signer<'info>, // The issuer
    #[account(
        seeds = [b"issuer", signer.key().as_ref()],
        bump,
    )]
    pub issuer_state: Account<'info, IssuerState>,
    /// CHECK: The user receiving the credential
    pub user: UncheckedAccount<'info>,
    #[account(
        init,
        payer = signer,
        space = 8 + 32 + 32 + 256 + 64 + 8, // Adjust space as needed for URI and ID
        seeds = [b"credential", user.key().as_ref(), skill_id.as_bytes()],
        bump
    )]
    pub credential: Account<'info, Credential>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct AdminState {
    pub admin: Pubkey,
}

#[account]
pub struct IssuerState {
    pub issuer: Pubkey,
    pub is_active: bool,
}

#[account]
pub struct Credential {
    pub user: Pubkey,
    pub issuer: Pubkey,
    pub metadata_uri: String, // e.g., ipfs://...
    pub skill_id: String,     // e.g., "solana-dev"
    pub issued_at: i64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Issuer is not authorized or active.")]
    UnauthorizedIssuer,
    #[msg("Issuer is already revoked.")]
    IssuerAlreadyRevoked,
}
