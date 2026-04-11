export type SkillsOnChain = {
  "address": "HEZngZCfHiTb8LtvCpYorPVpFHUYWj78z4nkrVsJzQ4M",
  "metadata": {
    "name": "skills_on_chain",
    "version": "0.1.0",
    "spec": "0.3.0",
    "serializer": "borsh"
  },
  "instructions": [
    {
      "name": "initializeAdmin",
      "discriminator": [35, 176, 8, 143, 42, 160, 61, 158],
      "accounts": [
        { "name": "adminState", "writable": true, "signer": false },
        { "name": "signer", "writable": true, "signer": true },
        { "name": "systemProgram", "writable": false, "signer": false }
      ],
      "args": []
    },
    {
      "name": "registerIssuer",
      "discriminator": [145, 117, 52, 59, 189, 27, 127, 18],
      "accounts": [
        { "name": "adminState", "writable": false, "signer": false },
        { "name": "admin", "writable": true, "signer": true },
        { "name": "issuer", "writable": false, "signer": false },
        { "name": "issuerState", "writable": true, "signer": false },
        { "name": "systemProgram", "writable": false, "signer": false }
      ],
      "args": []
    },
    {
      "name": "revokeIssuer",
      "discriminator": [17, 145, 62, 240, 50, 135, 145, 181],
      "accounts": [
        { "name": "adminState", "writable": false, "signer": false },
        { "name": "admin", "writable": true, "signer": true },
        { "name": "issuer", "writable": false, "signer": false },
        { "name": "issuerState", "writable": true, "signer": false }
      ],
      "args": []
    },
    {
      "name": "mintCredential",
      "discriminator": [136, 108, 131, 240, 163, 102, 204, 13],
      "accounts": [
        { "name": "signer", "writable": true, "signer": true },
        { "name": "issuerState", "writable": false, "signer": false },
        { "name": "user", "writable": false, "signer": false },
        { "name": "credential", "writable": true, "signer": false },
        { "name": "systemProgram", "writable": false, "signer": false }
      ],
      "args": [
        { "name": "metadataUri", "type": "string" },
        { "name": "skillId", "type": "string" },
        { "name": "tag", "type": "string" }
      ]
    },
    {
      "name": "createPortfolio",
      "discriminator": [54, 26, 137, 113, 59, 182, 53, 225],
      "accounts": [
        { "name": "user", "writable": true, "signer": true },
        { "name": "portfolio", "writable": true, "signer": false },
        { "name": "systemProgram", "writable": false, "signer": false }
      ],
      "args": [
        { "name": "_portfolioId", "type": "string" },
        { "name": "employer", "type": "pubkey" },
        { "name": "skills", "type": { "vec": "pubkey" } },
        { "name": "durationSeconds", "type": "i64" }
      ]
    }
  ],
  "accounts": [
    { "name": "adminState", "discriminator": [190, 42, 124, 96, 242, 52, 141, 28] },
    { "name": "issuerState", "discriminator": [29, 150, 183, 193, 203, 239, 192, 38] },
    { "name": "credential", "discriminator": [145, 44, 68, 220, 67, 46, 100, 135] },
    { "name": "portfolio", "discriminator": [94, 158, 71, 245, 122, 102, 110, 225] }
  ],
  "types": [
    {
      "name": "adminState",
      "type": { "kind": "struct", "fields": [{ "name": "admin", "type": "pubkey" }] }
    },
    {
      "name": "issuerState",
      "type": { "kind": "struct", "fields": [{ "name": "issuer", "type": "pubkey" }, { "name": "isActive", "type": "bool" }] }
    },
    {
      "name": "credential",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "user", "type": "pubkey" },
          { "name": "issuer", "type": "pubkey" },
          { "name": "metadataUri", "type": "string" },
          { "name": "skillId", "type": "string" },
          { "name": "tag", "type": "string" },
          { "name": "issuedAt", "type": "i64" }
        ]
      }
    },
    {
      "name": "portfolio",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "user", "type": "pubkey" },
          { "name": "employer", "type": "pubkey" },
          { "name": "skills", "type": { "vec": "pubkey" } },
          { "name": "createdAt", "type": "i64" },
          { "name": "expiresAt", "type": "i64" }
        ]
      }
    }
  ],
  "errors": [
    { "code": 6000, "name": "UnauthorizedIssuer", "msg": "Issuer is not authorized or active." },
    { "code": 6001, "name": "IssuerAlreadyRevoked", "msg": "Issuer is already revoked." },
    { "code": 6002, "name": "TooManySkills", "msg": "Cannot share more than 10 skills." }
  ]
};
