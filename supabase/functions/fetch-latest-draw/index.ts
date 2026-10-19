// supabase/functions/fetch-latest-draw/index.ts
// 동행복권 API 최신 당첨번호 크롤링 및 Supabase Upsert Edge Function

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const LOTTO_API_BASE = "https://www.dhlottery.co.kr/common.do?method=getLottoNumber";

interface LottoApiResponse {
  returnValue: "success" | "fail";
  drwNoDate: string;
  drwNo: number;
  drwtNo1: number;
  drwtNo2: number;
  drwtNo3: number;
  drwtNo4: number;
  drwtNo5: number;
  drwtNo6: number;
  bnusNo: number;
  firstWinamnt: number;
  firstPrzwnerCo: number;
  totSellamnt: number;
}

serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const drwNoParam = url.searchParams.get("drwNo");

    // 최신 회차 또는 특정 회차 결정
    let targetDrwNo = drwNoParam ? parseInt(drwNoParam, 10) : 1140;

    const res = await fetch(`${LOTTO_API_BASE}&drwNo=${targetDrwNo}`);
    const data: LottoApiResponse = await res.json();

    if (data.returnValue !== "success") {
      return new Response(JSON.stringify({ error: "Failed to fetch draw data", data }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const numbers = [
      data.drwtNo1,
      data.drwtNo2,
      data.drwtNo3,
      data.drwtNo4,
      data.drwtNo5,
      data.drwtNo6,
    ].sort((a, b) => a - b);

    const { error } = await supabase.from("lotto_draws").upsert({
      drw_no: data.drwNo,
      drw_no_date: data.drwNoDate,
      numbers,
      bnus_no: data.bnusNo,
      first_winamnt: data.firstWinamnt,
      first_przwner_co: data.firstPrzwnerCo,
      tot_sellamnt: data.totSellamnt,
    });

    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, message: `Synced draw #${data.drwNo}`, draw: data }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
