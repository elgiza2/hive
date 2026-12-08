import { Link } from "@tanstack/react-router";
import { Flower, Gift, Hexagon, Sparkles, Timer, Users } from "lucide-react";
import { useHive } from "@/lib/state";
import { nextSessionReward, sessionProgress, SESSION_MS, WELCOME_GIFT_HONEY, WELCOME_GIFT_NCTR, WELCOME_GIFT_USD } from "@/lib/economy";
import { HIVE_IMAGES, JAR_IMAGES } from "@/lib/hive-images";
import { BigButton, Chip, PosterCard, Ring } from "@/components/primitives";

function formatRemaining(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

const BEES = [
  { img: HIVE_IMAGES.scoutBee, name: "Scout Bee", tag: "Common" },
  { img: HIVE_IMAGES.workerBee, name: "Worker Bee", tag: "Common" },
  { img: HIVE_IMAGES.queenBee, name: "Queen Bee", tag: "Legendary" },
] as const;

const JARS = [
  { img: JAR_IMAGES.clover, name: "Clover Jar", tag: "1 petal" },
  { img: JAR_IMAGES.wildflower, name: "Wildflower Jar", tag: "3 petals" },
  { img: JAR_IMAGES.royal, name: "Royal Jelly Jar", tag: "5 petals" },
] as const;

export function HomePage() {
  const { state, busy, loading, startForaging, claimForage } = useHive();
  const progress = sessionProgress(state);
  const running = state.sessionStartedAt != null;
  const reward = nextSessionReward(state);
  const remaining = running && state.sessionStartedAt != null
    ? SESSION_MS - (Date.now() - state.sessionStartedAt)
    : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Hero — the bee floats on the page background. No image box, no
          crop, no dark gradient overlay: the old 4:3 banner + overlay read
          as a dark rectangle with a sharp bottom edge even though the
          pixels are transparent. Headline lives below the art, in flow. */}
      <section className="flex flex-col items-center pt-2 text-center">
        <img
          src={HIVE_IMAGES.heroBee}
          alt="A honey bee glowing in warm golden light"
          className="hive-art hive-float w-full max-w-[320px]"
          fetchPriority="high"
          decoding="async"
        />
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE — NECTAR · VOL. 01</p>
        <h1 className="font-display mt-1 text-5xl leading-[0.95] text-[#fff6e0]">
          FORAGE.
          <br />
          GATHER.
          <br />
          <span className="text-[#ffc700]">SHINE.</span>
        </h1>
        <p className="mt-2 max-w-[300px] text-sm text-[#fff6e0]/85">
          Send your bees out to the flowers. Every session brings home NECTAR.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#ffc700]/50 bg-[#0e0c0a]/80 px-3 py-1.5 backdrop-blur">
          <img src={HIVE_IMAGES.nectarCoin} alt="" className="hive-art h-6 w-6 rounded-full object-cover" />
          <span className="font-display text-lg leading-none text-[#fff6e0]">
            {state.coins.toLocaleString()} <span className="text-sm text-[#ffc700]">NCTR</span>
          </span>
        </div>
      </section>

      {/* $20 welcome gift — flat, granted once on signup. */}
      {state.welcomeClaimed && (
        <PosterCard className="flex items-center gap-4 border-[#ffc700]/40">
          <Gift size={28} className="shrink-0 text-[#ffc700]" />
          <div>
            <p className="font-display text-2xl leading-none text-[#ffc700]">${WELCOME_GIFT_USD} WELCOME GIFT</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {WELCOME_GIFT_NCTR} NCTR (= {WELCOME_GIFT_HONEY} HONEY) — welcome to the hive, beekeeper!
            </p>
          </div>
        </PosterCard>
      )}

      {/* Foraging — big worker bee, big reward, one big button. */}
      <PosterCard className="flex flex-col items-center px-6 py-8">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#ffc700]">START FORAGING</p>
        <p className="font-display mt-1 text-center text-3xl leading-none">FEED YOUR BEES, EARN NCTR</p>
        <div className="mt-5">
          <Ring progress={running ? progress : 0} size={260} stroke={14}>
            <img src={HIVE_IMAGES.workerBee} alt="Worker bee" className="hive-art h-32 w-32 rounded-full object-cover" />
            <span className="font-display mt-1 text-4xl text-[#fff6e0]">
              {state.coins.toLocaleString()}
              <span className="ml-1 text-lg text-[#ffc700]">NCTR</span>
            </span>
            <span className="text-sm font-bold text-muted-foreground">
              {running ? `Foraging · ${formatRemaining(remaining)}` : "Bees are resting"}
            </span>
          </Ring>
        </div>
        <p className="font-display mt-4 text-3xl text-[#ffc700]">+{reward} NCTR</p>
        <div className="mt-4 w-full">
          {running ? (
            <BigButton onClick={() => void claimForage()} disabled={progress < 1 || busy || loading}>
              {progress >= 1 ? `Claim +${reward} NCTR` : "Foraging… come back soon"}
            </BigButton>
          ) : (
            <BigButton onClick={() => void startForaging()} disabled={reward <= 0 || busy || loading}>
              <Timer size={18} /> Start foraging · +{reward} NCTR
            </BigButton>
          )}
          <p className="mt-3 text-center text-sm text-muted-foreground">
            Foraged today: {state.foragedToday} NCTR · Daily cap 2.5 NCTR free
          </p>
        </div>
      </PosterCard>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <PosterCard className="p-3 text-center">
          <Flower size={18} className="mx-auto text-[#ffc700]" />
          <p className="font-display mt-1 text-2xl">{state.petals}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Petals</p>
        </PosterCard>
        <PosterCard className="p-3 text-center">
          <Hexagon size={18} className="mx-auto text-[#ff6b1a]" />
          <p className="font-display mt-1 text-2xl">{state.jarsOpenedToday}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Jars today</p>
        </PosterCard>
        <PosterCard className="p-3 text-center">
          <Users size={18} className="mx-auto text-[#ffc700]" />
          <p className="font-display mt-1 text-2xl">{state.referrals}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Friends</p>
        </PosterCard>
      </div>

      {/* Meet the bees — large, clear bee cards. */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl">MEET THE BEES</h2>
          <Link to="/shop" className="text-xs font-bold uppercase tracking-wider text-[#ffc700]">
            Shop →
          </Link>
        </div>
        <div className="hive-row-fade flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {BEES.map((b) => (
            <Link key={b.name} to="/shop" className="w-44 shrink-0">
              <img src={b.img} alt={b.name} className="hive-art hive-art-fade aspect-square w-full object-cover" />
              <div className="px-1 pt-2 text-center">
                <p className="font-display text-xl leading-none">{b.name}</p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#ffc700]">{b.tag}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Honey jars — large, clear jar cards that read as honey at a glance. */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl">HONEY JARS</h2>
          <Link to="/jars" className="text-xs font-bold uppercase tracking-wider text-[#ffc700]">
            Open jars →
          </Link>
        </div>
        <div className="hive-row-fade flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {JARS.map((j) => (
            <Link key={j.name} to="/jars" className="w-44 shrink-0">
              <img src={j.img} alt={j.name} className="hive-art hive-art-fade aspect-square w-full object-cover" />
              <div className="px-1 pt-2 text-center">
                <p className="font-display text-xl leading-none">{j.name}</p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#ffc700]">{j.tag}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Tonight's blooms */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl">TONIGHT'S BLOOMS</h2>
          <Chip>
            <Sparkles size={12} /> Fresh
          </Chip>
        </div>
        <div className="hive-row-fade flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {BEES.map((b) => (
            <div key={b.name} className="w-36 shrink-0">
              <img src={b.img} alt={b.name} className="hive-art hive-art-fade aspect-square w-full object-cover" />
              <div className="px-1 pt-2 text-center">
                <p className="font-display text-lg leading-none">{b.name}</p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#ffc700]">{b.tag}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Missions teaser + invite */}
      <Link to="/missions">
        <PosterCard className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffc700]">Missions</p>
            <p className="font-display mt-1 text-2xl leading-none">EARN MORE NCTR</p>
            <p className="mt-1 text-xs text-muted-foreground">Join, follow, invite — up to 15 NCTR per mission.</p>
          </div>
          <span className="font-display text-3xl text-[#ffc700]">→</span>
        </PosterCard>
      </Link>
      <Link to="/profile" className="block px-1 py-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">Invite friends</p>
        <p className="font-display mt-1 text-3xl leading-none">
          GROW THE HIVE <span className="text-[#ffc700]">→</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">+7 NCTR for every verified friend who joins.</p>
      </Link>
    </div>
  );
}
