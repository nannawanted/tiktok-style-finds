import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

/** Règles du parrainage (les mêmes que dans la base de données et sur /parrainage). */
export type MyReferrals = {
  invited: number;
  validated: number;
  founder_rank: number | null;
  places_left: number;
  filleuls: { username: string; looks: number; joined: string }[];
};

export const LOOKS_TO_VALIDATE = 3;
export const REFERRALS_FOR_FOUNDER = 3;

export function useMyReferrals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-referrals", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_referrals" as never);
      if (error) throw error;
      return data as unknown as MyReferrals;
    },
  });
}

