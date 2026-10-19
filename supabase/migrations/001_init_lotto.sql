-- supabase/migrations/001_init_lotto.sql
-- StatLotto 역대 당첨 데이터 스키마 (Agent-Data-Infra)

CREATE TABLE IF NOT EXISTS lotto_draws (
    drw_no INT PRIMARY KEY,                         -- 회차 번호 (예: 1100)
    drw_no_date DATE NOT NULL,                      -- 추첨일자
    numbers INT2[6] NOT NULL,                       -- 6개 당첨번호 (오름차순 배열)
    bnus_no INT2 NOT NULL,                          -- 보너스 번호
    first_winamnt BIGINT NOT NULL,                  -- 1등 당첨금 (원)
    first_przwner_co INT NOT NULL,                  -- 1등 당첨 인원
    tot_sellamnt BIGINT,                            -- 총 판매금액
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 인덱스 생성 (성능 최적화)
CREATE INDEX IF NOT EXISTS idx_lotto_draws_date ON lotto_draws (drw_no_date DESC);
CREATE INDEX IF NOT EXISTS idx_lotto_draws_numbers ON lotto_draws USING GIN (numbers);

-- Row Level Security (RLS) 활성화
ALTER TABLE lotto_draws ENABLE ROW LEVEL SECURITY;

-- 익명 사용자 읽기 허용 정책
CREATE POLICY "Allow public read access to lotto_draws"
ON lotto_draws FOR SELECT
TO anon, authenticated
USING (true);
