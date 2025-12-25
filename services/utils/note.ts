import { AccountId, NoteType } from "@demox-labs/miden-sdk";
import { useClient } from "../../hooks/web3/useClient";

/**
 * Generates a random Word (4 Felt values) using cryptographically secure random values.
 * Each Felt is 256 bits (32 bytes).
 */
function generateRandomWord(): Array<bigint> {
  const felts: Array<bigint> = [];
  const bytesPerFelt = 32; // 256 bits = 32 bytes

  // Use Web Crypto API available in both browser and Node.js 18+
  const crypto =
    (typeof globalThis !== "undefined" && globalThis.crypto) ||
    (typeof window !== "undefined" && window.crypto);

  if (!crypto || !crypto.getRandomValues) {
    throw new Error("Cryptographically secure random number generator not available");
  }

  for (let i = 0; i < 4; i++) {
    const randomBytes = new Uint8Array(bytesPerFelt);
    crypto.getRandomValues(randomBytes);
    // Convert bytes to BigInt (little-endian)
    let value = BigInt(0);
    for (let j = 0; j < bytesPerFelt; j++) {
      value |= BigInt(randomBytes[j]) << BigInt(j * 8);
    }
    felts.push(value);
  }

  return felts;
}

export async function createP2IDNote(
  sender: AccountId,
  receiver: AccountId,
  faucet: AccountId,
  amount: number,
  noteType: NoteType
) {
  const { FungibleAsset, OutputNote, Note, NoteAssets, Word, Felt } =
    await import("@demox-labs/miden-sdk");

  return OutputNote.full(
    Note.createP2IDNote(
      sender,
      receiver,
      new NoteAssets([new FungibleAsset(faucet, BigInt(amount))]),
      noteType,
      Word.newFromFelts(
        generateRandomWord().map((value) => new Felt(value))
      ),
      new Felt(BigInt(0))
    )
  );
}

export async function createP2IDRNote(
  sender: AccountId,
  receiver: AccountId,
  faucet: AccountId,
  amount: number,
  noteType: NoteType,
  recallHeight: number
) {
  const { FungibleAsset, OutputNote, Note, NoteAssets, Word, Felt } =
    await import("@demox-labs/miden-sdk");

  return OutputNote.full(
    Note.createP2IDRNote(
      sender,
      receiver,
      new NoteAssets([new FungibleAsset(faucet, BigInt(amount))]),
      noteType,
      Word.newFromFelts(
        generateRandomWord().map((value) => new Felt(value))
      ),
      recallHeight,
      new Felt(BigInt(0))
    )
  );
}

export async function consumeAllNotes(accountId: string, noteIds: string[]) {
  const { getClient } = useClient();
  try {
    const client = await getClient();
    const { AccountId } = await import("@demox-labs/miden-sdk");
    const consumeTxRequest = client.newConsumeTransactionRequest(noteIds);
    const txResult = await client.newTransaction(
      AccountId.fromHex(accountId),
      consumeTxRequest
    );
    await client.submitTransaction(txResult);
  } catch (err) {
    throw new Error("Failed to consume notes");
  }
}

export async function getConsumableNotes(accountId: string) {
  const { getClient } = useClient();

  try {
    const client = await getClient();

    const notes = await client.getConsumableNotes(AccountId.fromHex(accountId));
    return notes;
  } catch (error) {
    throw new Error("Failed to fetch consumable notes");
  }
}
