use anchor_lang::prelude::*;

declare_id!("2WQ3zorFekQHrTqpzutL8rvxKjPaFNuEHjCmrtvZMb9m");

#[program]
pub mod skills_on_chain {
    use super::*;

    pub fn initialize_admin(ctx: Context<InitializeAdmin>) -> Result<()> {
        let admin_state = &mut ctx.accounts.admin_state;
        admin_state.admins = vec![ctx.accounts.signer.key()];
        Ok(())
    }

    pub fn add_admin(ctx: Context<AddAdmin>, new_admin: Pubkey) -> Result<()> {
        let admin_state = &mut ctx.accounts.admin_state;
        require!(admin_state.admins.len() < 10, ErrorCode::TooManyAdmins);
        require!(!admin_state.admins.contains(&new_admin), ErrorCode::AdminAlreadyExists);
        
        admin_state.admins.push(new_admin);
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
        tag: String,
    ) -> Result<()> {
        require!(ctx.accounts.issuer_state.is_active, ErrorCode::UnauthorizedIssuer);

        let credential = &mut ctx.accounts.credential;
        credential.user = ctx.accounts.user.key();
        credential.issuer = ctx.accounts.signer.key();
        credential.metadata_uri = metadata_uri;
        credential.skill_id = skill_id;
        credential.tag = tag;
        credential.issued_at = Clock::get()?.unix_timestamp;

        Ok(())
    }

    pub fn create_portfolio(
        ctx: Context<CreatePortfolio>,
        _portfolio_id: String,
        employer: Pubkey,
        skills: Vec<Pubkey>,
        duration_seconds: i64,
    ) -> Result<()> {
        require!(skills.len() <= 10, ErrorCode::TooManySkills);

        let portfolio = &mut ctx.accounts.portfolio;
        portfolio.user = ctx.accounts.user.key();
        portfolio.employer = employer;
        portfolio.skills = skills;
        let current_time = Clock::get()?.unix_timestamp;
        portfolio.created_at = current_time;
        portfolio.expires_at = current_time.checked_add(duration_seconds).unwrap();

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeAdmin<'info> {
    #[account(
        init,
        payer = signer,
        space = 8 + 4 + (32 * 10) + 64, // Space for 10 admins + padding
        seeds = [b"admin"],
        bump
    )]
    pub admin_state: Account<'info, AdminState>,
    #[account(mut)]
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AddAdmin<'info> {
    #[account(
        mut,
        seeds = [b"admin"],
        bump,
        constraint = admin_state.admins.contains(&admin.key()) @ ErrorCode::NotAnAdmin
    )]
    pub admin_state: Account<'info, AdminState>,
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct RegisterIssuer<'info> {
    #[account(
        seeds = [b"admin"],
        bump,
        constraint = admin_state.admins.contains(&admin.key()) @ ErrorCode::NotAnAdmin
    )]
    pub admin_state: Account<'info, AdminState>,
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: The public key of the new issuer
    pub issuer: UncheckedAccount<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + 32 + 1 + 8, // Added 8 buffer bytes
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
        constraint = admin_state.admins.contains(&admin.key()) @ ErrorCode::NotAnAdmin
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
#[instruction(metadata_uri: String, skill_id: String, tag: String)]
pub struct MintCredential<'info> {
    #[account(mut)] // Payer needs mut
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
        space = 8 + 32 + 32 + 256 + 64 + 64 + 8 + 128, // Extra buffer space for URIs and tags
        seeds = [b"credential", user.key().as_ref(), skill_id.as_bytes()],
        bump
    )]
    pub credential: Account<'info, Credential>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(portfolio_id: String)]
pub struct CreatePortfolio<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(
        init,
        payer = user,
        space = 1024, // Generous space to avoid any Borsh serialization/padding issues
        seeds = [b"portfolio", user.key().as_ref(), portfolio_id.as_bytes()],
        bump
    )]
    pub portfolio: Account<'info, Portfolio>,
    pub system_program: Program<'info, System>,
}

#[account]
pub struct AdminState {
    pub admins: Vec<Pubkey>,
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
    pub tag: String,          // e.g., "Frontend"
    pub issued_at: i64,
}

#[account]
pub struct Portfolio {
    pub user: Pubkey,
    pub employer: Pubkey,
    pub skills: Vec<Pubkey>,
    pub created_at: i64,
    pub expires_at: i64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Issuer is not authorized or active.")]
    UnauthorizedIssuer,
    #[msg("Issuer is already revoked.")]
    IssuerAlreadyRevoked,
    #[msg("Cannot share more than 10 skills.")]
    TooManySkills,
    #[msg("The signer is not an authorized admin.")]
    NotAnAdmin,
    #[msg("Admin list is full.")]
    TooManyAdmins,
    #[msg("This wallet is already an admin.")]
    AdminAlreadyExists,
}
