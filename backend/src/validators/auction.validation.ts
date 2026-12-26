import { z } from 'zod';

export const auctionSetupSchema = z.object({
  season_id: z.coerce.number().int().positive().default(10),
  auction_name: z.string().trim().min(3).max(180),
  auction_date: z.string().trim().nullable().optional(),
  initial_purse: z.coerce.number().min(500).max(100000000),
  max_squad_size: z.coerce.number().int().min(5).max(30),
  min_squad_size: z.coerce.number().int().min(1).max(25),
  icon_player_count: z.coerce.number().int().min(6).max(10).default(6),
  bid_increment: z.coerce.number().min(10).max(1000000).default(50),
  timer_seconds: z.coerce.number().int().min(5).max(120).default(15),
  allow_unsold_round: z.boolean().default(true),
  auto_sell: z.boolean().default(false),
  categories: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(100),
        order: z.coerce.number().int().min(1),
        basePrice: z.coerce.number().min(50).max(10000000),
      })
    )
    .min(1),
  icon_base_price: z.coerce.number().min(50).max(50000000).default(500),
});

export const selectIconPlayersSchema = z
  .object({
    playerIds: z.array(z.coerce.number().int().positive()).max(10).optional(),
    player_ids: z.array(z.coerce.number().int().positive()).max(10).optional(),
    lock: z.boolean().default(true),
  })
  .refine((d) => Boolean(d.playerIds || d.player_ids), {
    message: 'playerIds is required.',
  });

export const reorderPlayersSchema = z
  .object({
    orderedIds: z.array(z.coerce.number().int().positive()).min(1).optional(),
    ordered_auction_player_ids: z.array(z.coerce.number().int().positive()).min(1).optional(),
  })
  .refine((d) => Boolean(d.orderedIds || d.ordered_auction_player_ids), {
    message: 'orderedIds is required.',
  });

export const placeBidSchema = z
  .object({
    teamId: z.coerce.number().int().positive().optional(),
    team_id: z.coerce.number().int().positive().optional(),
    bidAmount: z.coerce.number().positive().optional(),
    bid_amount: z.coerce.number().positive().optional(),
    incrementAmount: z.coerce.number().positive().optional(),
  })
  .refine((d) => Boolean(d.teamId || d.team_id), {
    message: 'teamId is required.',
  })
  .refine((d) => Boolean(d.bidAmount || d.bid_amount || d.incrementAmount), {
    message: 'bidAmount or incrementAmount is required.',
  });

export const addUnsoldToRoundSchema = z
  .object({
    auctionPlayerIds: z.array(z.coerce.number().int().positive()).min(1).optional(),
    auction_player_ids: z.array(z.coerce.number().int().positive()).min(1).optional(),
  })
  .refine((d) => Boolean(d.auctionPlayerIds || d.auction_player_ids), {
    message: 'auctionPlayerIds is required.',
  });

export const createTeamOwnerSchema = z.object({
  team_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email(),
  password: z.string().min(6).max(100),
});
