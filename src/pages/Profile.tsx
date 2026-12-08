import { Copy, Gift, Share2, Users } from "lucide-react";
import { useHive } from "@/lib/state";
import { getTelegramUser } from "@/lib/telegram";
import { referralLink, REFERRAL_REWARD_NCTR } from "@/lib/missions";
import { WELCOME_GIFT_HONEY, WELCOME_GIFT_NCTR, WELCOME_GIFT_USD } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { BigButton, PosterCard } from "@/components/primitives";

export function ProfilePage() {
  const { state, config } = useHive();
  const user = getTelegramUser();
  const botUsername = config?.botUsername ?? null;
  const link = botUsername ? referralLink(user?.id ?? null, botUsername) : null;

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      alert("Invite link copied!");
    } catch {
      alert(link);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / PROFILE</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">YOUR COLONY</h1>
      </section>

      <PosterCard className="flex items-center gap-4">
        <img src={HIVE_IMAGES.heroBee} alt="Your bee" className="hive-art h-16 w-16 rounded-full object-cover" />
        <div>
          <p className="font-display text-2xl leading-none">{user?.first_name ?? "Beekeeper"}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {user?.username ? `@${user.username}` : "Telegram Mini App"}
          </p>
          <p className="mt-1 text-xs font-bold text-[#ffc700]">
            {state.coins.toLocaleString()} NCTR · {state.honey.toLocaleString()} HONEY · {(state.gram ?? 0).toLocaleString()} GRAM
          </p>
          {state.welcomeClaimed && (
            <p className="mt-1 flex items-center gap-1 text-xs font-bold text-[#ffc700]">
              <Gift size={12} /> ${WELCOME_GIFT_USD} welcome gift claimed — {WELCOME_GIFT_NCTR} NCTR (= {WELCOME_GIFT_HONEY} HONEY)
            </p>
          )}
        </div>
      </PosterCard>

      <PosterCard className="border-[#ffc700]/40">
        <div className="flex items-center gap-2">
          <Users size={20} className="text-[#ffc700]" />
          <h2 className="font-display text-xl">INVITE FRIENDS</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Every verified friend earns you +{REFERRAL_REWARD_NCTR} NCTR. Friends count once their account is verified.
        </p>
        <p className="font-display mt-3 text-4xl text-[#ffc700]">{state.referrals}</p>
        <p className="text-xs text-muted-foreground">friends in your colony</p>
        {link ? (
          <>
            <div className="mt-3 rounded-xl bg-secondary p-3 text-xs break-all">{link}</div>
            <div className="mt-3 flex gap-2">
              <BigButton onClick={copy}>
                <Copy size={16} /> Copy link
              </BigButton>
              <BigButton
                variant="ghost"
                onClick={() => {
                  if (navigator.share) navigator.share({ title: "Join HIVE", text: "Forage nectar and open honey jars with me!", url: link }).catch(() => undefined);
                  else copy();
                }}
              >
                <Share2 size={16} /> Share
              </BigButton>
            </div>
          </>
        ) : (
          <p className="mt-3 rounded-xl bg-secondary p-3 text-xs text-muted-foreground">
            Invite links activate once the HIVE Telegram bot is connected.
          </p>
        )}
      </PosterCard>

      <div className="grid grid-cols-3 gap-2 text-center">
        <PosterCard className="p-3">
          <p className="font-display text-2xl">{state.foragedToday}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Foraged today</p>
        </PosterCard>
        <PosterCard className="p-3">
          <p className="font-display text-2xl">{state.jarsOpenedToday}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Jars opened</p>
        </PosterCard>
        <PosterCard className="p-3">
          <p className="font-display text-2xl">{state.beePurchases.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Bees owned</p>
        </PosterCard>
      </div>
    </div>
  );
}
