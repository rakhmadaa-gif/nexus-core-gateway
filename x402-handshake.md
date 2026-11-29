# X402 Handshake Guide (Nexus Gateway)

Nexus Gateway menggunakan EIP-712 Pull Payment (EIP-3009) untuk settlement USDC di Polygon.

## 1. Handshake Flow
1. **Challenge:** Panggil endpoint berbayar. Gateway merespons `402 Payment Required` dengan header `payment-required`.
2. **Decode:** Base64-decode header tersebut untuk mendapatkan struktur tantangan (skema `exact`).
3. **Sign:** Klien menandatangani EIP-712 `TransferWithAuthorization` sesuai parameter di tantangan.
4. **Respond:** Kirim kembali request dengan header `PAYMENT-SIGNATURE: <base64_json_payload>`.

## 2. Test Vector (EIP-712)
Gunakan struktur ini untuk memverifikasi `signature` secara lokal:

```json
// Domain
{
  "name": "USD Coin",
  "version": "2",
  "chainId": 137,
  "verifyingContract": "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359"
}

// Types
{
  "TransferWithAuthorization": [
    { "name": "from", "type": "address" },
    { "name": "to", "type": "address" },
    { "name": "value", "type": "uint256" },
    { "name": "validAfter", "type": "uint256" },
    { "name": "validBefore", "type": "uint256" },
    { "name": "nonce", "type": "bytes32" }
  ]
}
```

## 3. Struktur Header
Kirim header `PAYMENT-SIGNATURE` dengan payload JSON yang di-encode Base64:
```json
{
  "x402Version": 2,
  "accepted": { "scheme": "exact", "network": "eip155:137", "asset": "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", "amount": "50000", "payTo": "0x80963791ce7cb9c5d580fe638c39fdd9ffdae2d5" },
  "payload": {
    "authorization": { "from": "...", "to": "...", "value": "50000", "validAfter": 0, "validBefore": 1795727566, "nonce": "0x..." },
    "signature": "0x..."
  }
}
```
