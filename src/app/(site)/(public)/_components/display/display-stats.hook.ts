import { useAtom } from "jotai";
import { useLayoutEffect, useRef, useState } from "react";

import { getStatistics, like } from "#lib/server/actions/visitor.actions";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";

import { deskLikedAtom } from "./stats.atom";
export function useDisplayStats() {
  const [stats, setStats] = useState<Awaited<
    ReturnType<typeof getStatistics>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [liked, setLiked] = useAtom(deskLikedAtom);
  const [pending, setPending] = useState(false);
  const liking = useRef(false);
  const [revision, setRevision] = useState(0);
  useLayoutEffect(() => {
    setLoading(true);
    let active = true;
    void getStatistics()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setNotice("");
      })
      .catch(() => {
        if (active) setNotice(copy.statsUnavailable);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  const handleLike = async () => {
    if (liked || liking.current) return;
    liking.current = true;
    setPending(true);
    try {
      const likes = await like();
      setLiked(true);
      setStats((previous) => (previous ? { ...previous, likes } : previous));
    } catch {
      setNotice(copy.likeFailed);
    } finally {
      liking.current = false;
      setPending(false);
    }
  };
  return {
    stats,
    loading,
    notice,
    liked,
    pending,
    like: handleLike,
    retry: () => setRevision((value) => value + 1),
  };
}

const copy = defaultDictionary.desk;
