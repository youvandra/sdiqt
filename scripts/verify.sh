#!/usr/bin/env bash
# Runs every no-build check from the README in one go and prints PASS, FAIL or SKIP per claim.
# Reads QoreChain diana over public REST and the sdiqt.xyz API and bundles; signs nothing.
# Needs: bash, curl, jq, python3. Two checks run once their tools exist: the STARK check needs
# `sdiqt-verify` on PATH (README, Quick start), the receipt signature check needs `pnpm install`.
# Usage: scripts/verify.sh
set -uo pipefail
cd "$(dirname "$0")/.."

REST=${REST:-https://api-testnet.qore.host}
SITE=${SITE:-https://sdiqt.xyz}

ROLLUP=sdiqt-1
OPERATOR=qor17fhcxn83a0l9lqs8dmyesp5xeqdxsphu0j87x3
TOWER=qor1uelq3hzhnt6q6g7qts2uhscwct6l87yu48zczh
USER_ADDR=qor1lk7fdflxvyxes9tudqzgkm65uss2pf5ehh6q63
VKEY=db524751acbbee71eeddae759b6ef92513fe787d8f88585c5d3e38252be32065

# Batch 3: a proven batch whose withdrawal was paid.
B3_SUBMIT=FC48D936F9B446211EFE68A6C7B0B72DE82A36AD42B5F9C764E4E74177C2ECA4
B3_QSTR=A4A268B92FDF86FAFB65A0CD536B875D47C06C3C6FD99BAE51595087D3AB9E48
B3_BUNDLE=batch-3-FC48D936F9B4
B3_WITHDRAW=D4E2A450F041A503B15C6B971C37ABF119F61F3C32DF9D1457FFF6C17D954619
# Batch 5: the sealed exit the tower opened, then its payout.
B5_EXIT_POST=C451E0592E1DF074F9B2F74F347B876B6F81A310E5C17C941B0B372C99B45F48
B5_WITHDRAW=E9C47252AEF6E76E98B240A48757E9A397AEC734A42941501D312F384EEC3F3E
# Batch 12: the staged wrong root, the challenge that rejected it, the honest resubmission.
B12_STAGED=B503A9D0ED7A273F0A7BF16CB796F4E30669BEA1E6FD77EFD35E824351DC65D7
B12_CHALLENGE=A93FED3A90776DEA7084A8B4C7F3CF33A533BD71CD2686D297B16E7C9DFA82F6
B12_HONEST=8722F05D69E755C75260EE30ADE12496CC0DF80543F7394140D9702D18807274

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

pass=0
fail=0
skip=0

# check <claim> <got> <want>: exact match.
check() {
  if [ "$2" = "$3" ]; then
    pass=$((pass + 1))
    printf 'PASS  %s\n      %s\n' "$1" "$2"
  else
    fail=$((fail + 1))
    printf 'FAIL  %s\n      got:  %s\n      want: %s\n' "$1" "${2:-<nothing>}" "$3"
  fi
}

skipped() {
  skip=$((skip + 1))
  printf 'SKIP  %s\n      %s\n' "$1" "$2"
}

now() { printf '      now: %s\n' "$1"; }

get() { curl -sS -m 30 --retry 2 -A curl/8 "$1" 2>/dev/null; }

# tx <hash> <jq filter over the first message>: "code <n> " followed by the filter's output.
tx() { get "$REST/cosmos/tx/v1beta1/txs/$1" | jq -r "\"code \(.tx_response.code) \" + (.tx.body.messages[0] | $2)" 2>/dev/null; }

tx_time() { get "$REST/cosmos/tx/v1beta1/txs/$1" | jq -r '.tx_response.timestamp' 2>/dev/null; }
tx_height() { get "$REST/cosmos/tx/v1beta1/txs/$1" | jq -r '.tx_response.height' 2>/dev/null; }

b64hex() { python3 -I -c 'import base64,sys; print(base64.b64decode(sys.argv[1]).hex())' "$1"; }

# qstr <base64>: the decoded QSTR v1 fields (specs/qstr-v1.md) as one JSON object.
qstr() {
  python3 -I - "$1" <<'PY'
import base64, json, struct, sys
b = base64.b64decode(sys.argv[1])
i = 0
def take(n):
    global i
    v = b[i:i + n]; i += n
    if len(v) != n: raise SystemExit("truncated")
    return v
def lp(): return take(take(1)[0]).decode()
def u64(): return str(struct.unpack(">Q", take(8))[0])
def h32(): return take(32).hex()
if take(4) != b"QSTR" or take(1) != b"\x01": raise SystemExit("not QSTR v1")
f = dict(chain_id=lp(), rollup_id=lp(), batch_index=u64(), inbox_from=u64(), inbox_end=u64(),
         prev_state_root=h32(), state_root=h32(), withdrawals_root=h32(), data_hash=h32(),
         sig_mode={1: "full", 2: "v0"}[take(1)[0]], program_vkey_hash=h32(), prover_id=lp(),
         chunk_count=str(struct.unpack(">H", take(2))[0]), proof_root=h32(), manifest_sha256=h32())
if i != len(b): raise SystemExit("trailing bytes")
print(json.dumps(f))
PY
}

for tool in curl jq python3; do
  command -v "$tool" >/dev/null || { echo "missing tool: $tool"; exit 2; }
done

echo "== The rollup on QoreChain"
check "$ROLLUP runs qledger-v1 with based sequencing and optimistic settlement, window 3,600 s" \
  "$(get "$REST/qorechain/rdk/v1/rollup/$ROLLUP" | jq -r '.rollup | "\(.execution_vm) \(.sequencing) \(.settlement_mode) \(.challenge_window_sec) s, creator \(.creator)"')" \
  "qledger-v1 based optimistic 3600 s, creator $OPERATOR"
check "the operator signs with a registered ML-DSA-87 key, possession proven" \
  "$(get "$REST/qorechain/pqc/v1/account/$OPERATOR" | jq -r '.account | "\(.algorithm_name) \(.key_type) proven=\(.possession_proven)"')" \
  "dilithium5 hybrid proven=true"
check "the watchtower signs receipts with a registered ML-DSA-87 key" \
  "$(get "$REST/qorechain/pqc/v1/account/$TOWER" | jq -r '.account | "\(.algorithm_name) \(.key_type) proven=\(.possession_proven)"')" \
  "dilithium5 hybrid proven=true"
check "the watchtower holds a registered ML-KEM-1024 key for sealed exits" \
  "$(get "$REST/qorechain/pqc/v1/kem/$TOWER" | jq -r '.key | "\(.algorithm_name) \(.public_key)"' | python3 -I -c 'import base64,sys; a,k=sys.stdin.read().split(); print(a, len(base64.b64decode(k)), "bytes")')" \
  "mlkem1024 1568 bytes"

echo "== A STARK bundle bound to the chain (batch 3)"
qstr_b64=$(get "$REST/cosmos/tx/v1beta1/txs/$B3_QSTR" | jq -r '.tx.body.messages[0].data' 2>/dev/null)
q=$(qstr "$qstr_b64" 2>/dev/null || echo '{}')
check "the operator posted a QSTR v1 commitment for batch 3 to the $ROLLUP inbox" \
  "$(tx "$B3_QSTR" '"\(.["@type"] | split(".") | last) by \(.poster)"') $(jq -r '"\(.rollup_id) batch \(.batch_index)"' <<<"$q")" \
  "code 0 MsgPostRollupData by $OPERATOR $ROLLUP batch 3"
submitted_root=$(b64hex "$(get "$REST/cosmos/tx/v1beta1/txs/$B3_SUBMIT" | jq -r '.tx.body.messages[0].state_root')")
check "the QSTR names the state root the operator submitted in MsgSubmitBatch" \
  "$(jq -r .state_root <<<"$q")" "$submitted_root"
check "the QSTR pins the SP1 program by its verifying key hash" \
  "$(jq -r .program_vkey_hash <<<"$q")" "$VKEY"
mkdir -p "$WORK/$B3_BUNDLE"
get "$SITE/bundles/$B3_BUNDLE/manifest.json" >"$WORK/$B3_BUNDLE/manifest.json"
get "$SITE/bundles/$B3_BUNDLE/chunk-0.bin" >"$WORK/$B3_BUNDLE/chunk-0.bin"
check "the bundle served at sdiqt.xyz hashes to the manifest SHA-256 posted on chain" \
  "$(jq -cjS . "$WORK/$B3_BUNDLE/manifest.json" | python3 -I -c 'import hashlib,sys; print(hashlib.sha256(sys.stdin.buffer.read()).hexdigest())')" \
  "$(jq -r .manifest_sha256 <<<"$q")"
check "the served chunk proof hashes to the proof root posted on chain" \
  "$(python3 -I -c 'import hashlib,sys; c=hashlib.sha256(open(sys.argv[1],"rb").read()).digest(); print(hashlib.sha256(b"sdiqt/proofs/v1"+(1).to_bytes(2,"big")+c).hexdigest())' "$WORK/$B3_BUNDLE/chunk-0.bin")" \
  "$(jq -r .proof_root <<<"$q")"
if command -v sdiqt-verify >/dev/null; then
  check "the STARK verifies against the pinned program" \
    "$(sdiqt-verify bundle "$WORK/$B3_BUNDLE" --vkey-hash "$VKEY" 2>&1 | head -1 | cut -d' ' -f1)" "VALID"
  cp -R "$WORK/$B3_BUNDLE" "$WORK/flipped"
  python3 -I -c 'import sys; p=sys.argv[1]; b=bytearray(open(p,"rb").read()); b[len(b)//2]^=1; open(p,"wb").write(b)' "$WORK/flipped/chunk-0.bin"
  check "the same check fails after one byte of the proof is flipped" \
    "$(sdiqt-verify bundle "$WORK/flipped" --vkey-hash "$VKEY" 2>&1 | head -1 | cut -d' ' -f1)" "INVALID"
else
  skipped "the STARK verifies against the pinned program, and fails with one byte flipped" \
    "install sdiqt-verify first (README, Quick start), then run this script again"
fi

echo "== A wrong root is rejected on chain (batch 12)"
staged=$(b64hex "$(get "$REST/cosmos/tx/v1beta1/txs/$B12_STAGED" | jq -r '.tx.body.messages[0].state_root')")
honest=$(b64hex "$(get "$REST/cosmos/tx/v1beta1/txs/$B12_HONEST" | jq -r '.tx.body.messages[0].state_root')")
check "the staged batch 12 differs from the honest resubmission in the last root byte only" \
  "${staged:0:62} ${staged:62:2} vs ${honest:62:2}" "${honest:0:62} ${staged:62:2} vs ${honest:62:2}"
[ "${staged:62:2}" != "${honest:62:2}" ] || check "the two roots differ" "equal" "different"
check "an independent challenger's MsgChallengeBatch on batch 12 succeeded" \
  "$(tx "$B12_CHALLENGE" '"\(.["@type"] | split(".") | last) batch \(.batch_index) by \(.challenger | if . == "'"$OPERATOR"'" or . == "'"$TOWER"'" then "us" else "another account" end)"')" \
  "code 0 MsgChallengeBatch batch 12 by another account"
t0=$(tx_time "$B12_STAGED")
t1=$(tx_time "$B12_CHALLENGE")
blocks=$(($(tx_height "$B12_CHALLENGE") - $(tx_height "$B12_STAGED")))
seconds=$(python3 -I -c 'import sys; from datetime import datetime as d; f=lambda s: d.fromisoformat(s.replace("Z","+00:00")); print(int((f(sys.argv[2])-f(sys.argv[1])).total_seconds()))' "$t0" "$t1")
check "the challenge landed 10 s and 7 blocks after the wrong root, by block time" \
  "$seconds s, $blocks blocks ($t0 -> $t1)" "10 s, 7 blocks ($t0 -> $t1)"

echo "== Withdrawals are paid"
check "MsgExecuteWithdrawal paid the 2 QOR withdrawal of batch 3" \
  "$(tx "$B3_WITHDRAW" '"batch \(.batch_index) \(.amount)\(.denom) to \(.recipient)"')" \
  "code 0 batch 3 2000000uqor to $USER_ADDR"
check "the watchtower opened the sealed exit at its release height and posted it" \
  "$(tx "$B5_EXIT_POST" '"\(.["@type"] | split(".") | last) by \(.poster)"')" \
  "code 0 MsgPostRollupData by $TOWER"
check "MsgExecuteWithdrawal paid the sealed exit's 2.5 QOR from batch 5" \
  "$(tx "$B5_WITHDRAW" '"batch \(.batch_index) \(.amount)\(.denom) to \(.recipient)"')" \
  "code 0 batch 5 2500000uqor to $USER_ADDR"

echo "== The watchtower signs what it found"
get "$SITE/api/receipts/3" >"$WORK/receipt-3.json"
check "the batch 3 receipt says final and proven, with the QSTR's program and proof root" \
  "$(jq -r '.body | "\(.settlement) \(.validity) \(.proof.program_vkey_hash) \(.proof.proof_root) by \(.issuer)"' "$WORK/receipt-3.json")" \
  "final proven $VKEY $(jq -r .proof_root <<<"$q") by $TOWER"
if [ -d node_modules/.pnpm ] && command -v node >/dev/null; then
  key=$(get "$REST/qorechain/pqc/v1/account/$TOWER" | jq -r .account.public_key)
  got=$(node --input-type=module -e '
    import { readFileSync } from "node:fs";
    import { verifyDocument } from "./packages/protocol/src/sign.ts";
    const r = JSON.parse(readFileSync(process.argv[1], "utf8"));
    const pk = Buffer.from(process.argv[2], "base64");
    const ok = verifyDocument(r.body, Buffer.from(r.signature, "hex"), pk, "sdiqt/receipt/v1");
    const changed = verifyDocument({ ...r.body, validity: "mismatch" }, Buffer.from(r.signature, "hex"), pk, "sdiqt/receipt/v1");
    console.log(`signature ${ok ? "valid" : "invalid"}, changed body ${changed ? "valid" : "invalid"}`);
  ' "$WORK/receipt-3.json" "$key" 2>&1)
  check "its ML-DSA-87 signature verifies under the key on chain, and a changed body does not" \
    "$got" "signature valid, changed body invalid"
else
  skipped "its ML-DSA-87 signature verifies under the key on chain" "run pnpm install first, then run this script again"
fi
health=$(get "$SITE/api/health")
check "the watchtower is online and reading the chain" "$(jq -r .status <<<"$health")" "ok"
now "$(jq -r '"\(.batches) batches, last receipt batch \(.last_receipt.batch_index) \(.last_receipt.settlement) + \(.last_receipt.validity), block \(.last_poll_height)"' <<<"$health")"

echo "== Every qledger-v1 rollup on diana"
rollups=$(get "$SITE/api/rollups")
check "the watchtower lists $ROLLUP as its STARK tier among the watched rollups" \
  "$(jq -r '"\(.reference) \(.rollups[] | select(.rollup_id == "'"$ROLLUP"'") | .tier)"' <<<"$rollups")" \
  "$ROLLUP stark"
now "$(jq -r '"\(.rollups | length) rollups, \([.rollups[] | .batches | tonumber] | add) batches checked, \([.rollups[] | .mismatches_total | tonumber] | add) wrong roots found, \([.rollups[] | .mismatches_rejected | tonumber] | add) rejected by QoreChain"' <<<"$rollups")"

echo
if [ "$fail" -eq 0 ]; then
  printf 'ALL CHECKS PASSED (%d/%d)' "$pass" "$pass"
  [ "$skip" -gt 0 ] && printf ', %d skipped' "$skip"
  echo
else
  printf '%d of %d CHECKS FAILED\n' "$fail" "$((pass + fail))"
fi
[ "$fail" -eq 0 ]
