// ルート条件の選択肢。value はバックエンド(backend/prompt.py)の対応表のキーと一致させる

export interface RouteOption {
  label: string;
  value: string;
}

export const distanceOptions: RouteOption[] = [
  { label: "サクッと", value: "short" },
  { label: "ほどよく", value: "medium" },
  { label: "ガッツリ", value: "long" },
];

export const durationOptions: RouteOption[] = [
  { label: "30分", value: "30min" },
  { label: "1時間", value: "1h" },
  { label: "半日", value: "half_day" },
];

export const purposeOptions: RouteOption[] = [
  { label: "リフレッシュ", value: "refresh" },
  { label: "ストレス解消", value: "meditation" },
  { label: "観光", value: "sightseeing" },
  { label: "自然を感じる", value: "nature" },
  { label: "フィットネス", value: "fitness" },
];
