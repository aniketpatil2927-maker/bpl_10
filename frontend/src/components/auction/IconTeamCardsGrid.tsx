import React from 'react';
import { Coins, Crown, Trophy } from 'lucide-react';
import { TeamPurseView, TeamSquadItem } from '../../types/auction';
import { TeamEmblem } from '../../utils/teamLogos';

export interface OfficialIconTeamCard {
  teamCode: string;
  teamName: string;
  ownerName: string;
  iconPlayerName: string;
  photoUrl: string;
  coins: number;
  coinsMarathi: string;
  isHighestBid?: boolean;
  accentGradient: string;
  borderClass: string;
}

export const OFFICIAL_ICON_TEAM_CARDS: OfficialIconTeamCard[] = [
  {
    teamCode: 'raigad-ranveer',
    teamName: 'रायगड रणवीर',
    ownerName: 'MR. पाटील',
    iconPlayerName: 'अनिकेत मुदाळकर',
    photoUrl: '/images/icons/aniket-mudalkar.jpg',
    coins: 2800,
    coinsMarathi: '२,८०० पॉईंट्स',
    isHighestBid: true,
    accentGradient: 'from-amber-500/25 via-red-900/30 to-slate-900',
    borderClass: 'border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.28)]',
  },
  {
    teamCode: 'pratapgad-hillrose',
    teamName: 'पन्हाळा शूरवीर',
    ownerName: 'सिद्धार्थ सचिन पाटील',
    iconPlayerName: 'वैभव पाटील',
    photoUrl: '/images/icons/vaibhav-patil.jpg',
    coins: 2400,
    coinsMarathi: '२,४०० पॉईंट्स',
    accentGradient: 'from-yellow-500/20 via-amber-900/25 to-slate-900',
    borderClass: 'border-amber-400/40',
  },
  {
    teamCode: 'shivneri-yoddha',
    teamName: 'शिवनेरी योद्धा',
    ownerName: 'अन्वित संदीप पाटील',
    iconPlayerName: 'अमोल पाटील हांडे',
    photoUrl: '/images/icons/amol-patil-hande.jpg',
    coins: 2200,
    coinsMarathi: '२,२०० पॉईंट्स',
    accentGradient: 'from-emerald-500/20 via-teal-900/25 to-slate-900',
    borderClass: 'border-emerald-400/40',
  },
  {
    teamCode: 'sinhgad-rakshak',
    teamName: 'सिंहगड रक्षक',
    ownerName: 'आरडे फार्मिंग',
    iconPlayerName: 'महेश पाटील',
    photoUrl: '/images/icons/mahesh-patil.jpg',
    coins: 2000,
    coinsMarathi: '२,००० पॉईंट्स',
    accentGradient: 'from-orange-500/20 via-orange-950/30 to-slate-900',
    borderClass: 'border-orange-400/40',
  },
  {
    teamCode: 'pratapgad-shiledar',
    teamName: 'प्रतापगड शिलेदार',
    ownerName: 'विनोद हिंदुराव मुदाळकर',
    iconPlayerName: 'विनायक मुदाळकर',
    photoUrl: '/images/icons/vinayak-mudalkar.jpg',
    coins: 500,
    coinsMarathi: '५०० पॉईंट्स',
    accentGradient: 'from-purple-500/20 via-indigo-950/30 to-slate-900',
    borderClass: 'border-purple-400/40',
  },
  {
    teamCode: 'rajgad-rajrani',
    teamName: 'राजगड पराक्रमी',
    ownerName: 'बाजीराव शंकर पाटील',
    iconPlayerName: 'नितीन शेटके',
    photoUrl: '/images/icons/nitin-shetke.jpg',
    coins: 500,
    coinsMarathi: '५०० पॉईंट्स',
    accentGradient: 'from-blue-500/20 via-blue-950/30 to-slate-900',
    borderClass: 'border-blue-400/40',
  },
];

interface IconTeamCardsGridProps {
  teamSquads?: TeamSquadItem[];
  teamPurses?: TeamPurseView[];
  dark?: boolean;
}

export const IconTeamCardsGrid: React.FC<IconTeamCardsGridProps> = ({
  teamSquads,
  teamPurses,
  dark = true,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-400 border border-amber-400/40">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <h2
              className={`text-lg font-extrabold md:text-xl ${
                dark ? 'text-white' : 'text-slate-900'
              }`}
            >
              BPL Season 10 — संघ व आयकॉन खेळाडू (Icon Players &amp; Coins)
            </h2>
            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              प्रत्येक संघाचा आयकॉन खेळाडू, मालक व बोली पॉईंट्स (Coins)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {OFFICIAL_ICON_TEAM_CARDS.map((card, index) => {
          const liveSquad = teamSquads?.find((t) => t.team_code === card.teamCode);
          const livePurse = teamPurses?.find((t) => t.team_code === card.teamCode);
          const liveIconPlayer = liveSquad?.squad.find((p) => p.player_type === 'ICON');
          const playerPhoto = liveIconPlayer?.photo_data || card.photoUrl;
          const displayPlayerName = liveIconPlayer?.player_name || card.iconPlayerName;
          const displayCoins = liveIconPlayer?.sold_price
            ? `${liveIconPlayer.sold_price.toLocaleString('en-IN')} पॉईंट्स`
            : card.coinsMarathi;

          return (
            <div
              key={card.teamCode}
              className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${card.accentGradient} ${card.borderClass} p-4 text-white shadow-xl transition-transform hover:-translate-y-0.5`}
            >
              {card.isHighestBid && (
                <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow-lg">
                  <Trophy className="h-3.5 w-3.5" />
                  सर्वाधिक बोली!
                </div>
              )}

              {/* Team Header with Logo */}
              <div className="flex items-center gap-3 pr-24">
                <div className="relative shrink-0">
                  <TeamEmblem
                    code={card.teamCode}
                    className="h-14 w-14 border-2 border-amber-400/60 bg-slate-950"
                  />
                  <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950 shadow">
                    {index + 1}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-extrabold text-amber-300">
                    🚩 {card.teamName}
                  </h3>
                  <p className="truncate text-xs font-medium text-slate-300">
                    मालक: {card.ownerName}
                  </p>
                </div>
              </div>

              {/* Icon Player Card with Image */}
              <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-amber-400/60 bg-slate-800 shadow-md">
                  <img
                    src={playerPhoto}
                    alt={displayPlayerName}
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-slate-950/80 py-0.5 text-center text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                    ICON
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    👤 आयकॉन प्लेयर
                  </div>
                  <div className="truncate text-base font-extrabold text-white">
                    {displayPlayerName}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-2.5 py-1 text-xs font-extrabold text-amber-300 border border-amber-400/30">
                    <Coins className="h-3.5 w-3.5 text-amber-400" />
                    <span>बोली: {displayCoins}</span>
                  </div>
                </div>
              </div>

              {/* Optional Live Purse Footer */}
              {livePurse && (
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-slate-300">
                  <span>
                    शिल्लक Coins:{' '}
                    <strong className="text-emerald-400">
                      {livePurse.remaining_purse.toLocaleString('en-IN')} Pts
                    </strong>
                  </span>
                  <span>
                    खेळाडू: <strong className="text-white">{livePurse.players_bought}</strong>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
