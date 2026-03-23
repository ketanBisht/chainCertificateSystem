/**
 * Program IDL in type form for Anchor tests.
 * Fully compliant with Anchor 0.30.0.
 */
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
      "discriminator": number[],
      "accounts": [
        { "name": "adminState", "writable": boolean, "signer": boolean },
        { "name": "signer", "writable": boolean, "signer": boolean },
        { "name": "systemProgram", "writable": boolean, "signer": boolean }
      ],
      "args": []
    },
    {
      "name": "registerIssuer",
      "discriminator": number[],
      "accounts": [
        { "name": "adminState", "writable": boolean, "signer": boolean },
        { "name": "admin", "writable": boolean, "signer": boolean },
        { "name": "issuer", "writable": boolean, "signer": boolean },
        { "name": "issuerState", "writable": boolean, "signer": boolean },
        { "name": "systemProgram", "writable": boolean, "signer": boolean }
      ],
      "args": []
    },
    {
      "name": "revokeIssuer",
      "discriminator": number[],
      "accounts": [
        { "name": "adminState", "writable": boolean, "signer": boolean },
        { "name": "admin", "writable": boolean, "signer": boolean },
        { "name": "issuer", "writable": boolean, "signer": boolean },
        { "name": "issuerState", "writable": boolean, "signer": boolean }
      ],
      "args": []
    },
    {
      "name": "mintCredential",
      "discriminator": number[],
      "accounts": [
        { "name": "signer", "writable": boolean, "signer": boolean },
        { "name": "issuerState", "writable": boolean, "signer": boolean },
        { "name": "user", "writable": boolean, "signer": boolean },
        { "name": "credential", "writable": boolean, "signer": boolean },
        { "name": "systemProgram", "writable": boolean, "signer": boolean }
      ],
      "args": [
        { "name": "metadataUri", "type": "string" },
        { "name": "skillId", "type": "string" }
      ]
    }
  ],
  "accounts": [
    { "name": "adminState", "discriminator": number[] },
    { "name": "issuerState", "discriminator": number[] },
    { "name": "credential", "discriminator": number[] }
  ],
  "types": [
    {
      "name": "adminState",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "admin", "type": "pubkey" }
        ]
      }
    },
    {
      "name": "issuerState",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "issuer", "type": "pubkey" },
          { "name": "isActive", "type": "bool" }
        ]
      }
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
          { "name": "issuedAt", "type": "i64" }
        ]
      }
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "unauthorizedIssuer",
      "msg": "Issuer is not authorized or active."
    },
    {
      "code": 6001,
      "name": "issuerAlreadyRevoked",
      "msg": "Issuer is already revoked."
    }
  ]
};
