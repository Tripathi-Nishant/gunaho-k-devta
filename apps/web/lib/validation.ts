import { z } from "zod";

const hex64 = z.string().regex(/^[0-9a-f]{64}$/i, "Must be 64 hex chars");

export const createWorkshopSchema = z.object({
  name: z.string().trim().min(2).max(60),
  theme: z.string().trim().min(1).max(32).optional().default("victorian-night"),
  giftBudget: z.string().trim().min(1).max(24).optional().default("$25"),
  giftDate: z.string().trim().min(4).max(40),
});

export const joinWorkshopSchema = z.object({
  displayName: z.string().trim().min(1).max(32),
  avatar: z.string().trim().min(1).max(32).optional().default("elf-brass"),
  boxPk: hex64,
  signPk: hex64,
  entropyCommit: hex64,
  forbiddenTargetIds: z.array(z.string().min(1)).max(20).optional().default([]),
});

export const entropyRevealSchema = z.object({
  elfId: z.string().min(1),
  entropyHex: hex64,
});

export const confirmSchema = z.object({
  epoch: z.number().int().positive(),
  giverId: z.string().min(1),
  tag: hex64,
  signature: z.string().regex(/^[0-9a-f]{128}$/i, "Must be 128 hex chars"),
});

export const auctionBidSchema = z.object({
  elfId: z.string().min(1),
  bidCommit: hex64,
});

export const auctionRevealSchema = z.object({
  elfId: z.string().min(1),
  amount: z.number().int().min(0).max(10000),
  nonce: z.string().min(8).max(128),
});

export const wishlistSchema = z.object({
  elfId: z.string().min(1),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        url: z.string().url().optional().or(z.literal("")),
        note: z.string().max(160).optional(),
        price: z.string().max(24).optional(),
      })
    )
    .max(15),
  shipping: z
    .object({
      city: z.string().trim().max(60).optional(),
      address: z.string().trim().max(180).optional(),
      deliveryNote: z.string().trim().max(160).optional(),
    })
    .optional()
    .default({}),
});
