// 本檔由安收客 ansure.tw 計算核心自動同步，請勿直接修改；以 lib/rental-calc 為準。
// 法規版本資料檔：計算核心用到的每一項法規數字，都要在這裡登錄來源與查核狀態。
// confirmed=false 的項目不得當成正式結果；計算結果會帶 status:"pending" 讓介面標示「待查證」。
// 本檔同步輸出到開源專案 taiwan-landlord-tools（scripts/export-oss.mjs）。

/** 法規資料版本：任何法規數字或來源變動時更新（YYYY.MM.DD-序號），並記入 CHANGELOG */
export const LEGAL_DATA_VERSION = "2026.11.28-4";
export const LEGAL_DATA_CHECKED_ON = "2026-11-28";

export type LegalSource = {
  id: string;
  law: string; // 法規名稱
  article: string; // 條文／點次
  url: string; // 官方來源網址（無官方網址者註明）
  effectiveFrom?: string; // 生效日期 YYYY-MM-DD
  incomeYear?: number; // 適用所得年度（西元）
  cities?: ("tpe" | "ntpc" | "all")[];
  phase?: string; // 計畫期別
  checkedOn: string; // 最後查核日期
  confirmed: boolean; // 是否已以官方原文確認
  exceptions?: string; // 例外條件
  summary: string;
};

export const LEGAL_SOURCES: LegalSource[] = [
  {
    id: "housing-act-15",
    law: "住宅法",
    article: "第 15 條（公益出租人）",
    url: "https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=D0060073&flno=15",
    cities: ["all"],
    checkedOn: "2026-11-20",
    confirmed: true,
    exceptions: "承租人須接受主管機關租金補貼或其他機關租金補貼；房東須經認定為公益出租人。",
    summary: "每屋每月租金收入 15,000 元以下免納綜所稅；超過部分依一般標準（43%）減除必要費用。",
  },
  {
    id: "housing-act-23",
    law: "住宅法",
    article: "第 23 條（社會住宅包租代管租稅優惠）",
    url: "https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=D0060073&flno=23",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "須出租予主管機關或租屋服務事業轉租（包租），或委託其代為管理（代租代管）作社會住宅使用。",
    summary: "每屋每月租金收入 15,000 元以下免稅；超過部分未能提出費用證明者，按 60% 計算必要損耗及費用。",
  },
  {
    id: "rental-act-17",
    law: "租賃住宅市場發展及管理條例",
    article: "第 17 條（民間包租代管減徵）",
    url: "https://www.etax.nat.gov.tw/etwmain/tax-info/understanding/tax-q-and-a/national/individual-income-tax/taxation-scope/which-income/bjlJM08",
    effectiveFrom: "2023-06-27",
    cities: ["all"],
    checkedOn: "2026-11-20",
    confirmed: true,
    exceptions:
      "個人住宅所有權人委託代管業或出租予包租業轉租、租期一年以上、供居住使用。行政院 112.3.25 院臺建字第 1121005562 號令延長至 117.6.26，條例規定以延長一次為限；不得與住宅法第 15、23 條重複適用。",
    summary: "每屋每月租金收入 6,000 元以下免稅；6,000–20,000 元部分必要費用 53%；超過 20,000 元部分 43%。",
  },
  {
    id: "rental-expense-standard",
    law: "財政部 115.5.18 台財稅字第11404691701號令（財產租賃必要損耗及費用標準）",
    article: "個人出租房屋（一般）",
    url: "https://gazette.nat.gov.tw/egFront/eguploadpubWrapper?file=%2FEG_FileManager%2Feguploadpub%2Feg032088%2Fch04%2Ftype2%2Fgov30%2Fnum6%2FEg.htm&metaid=165652",
    effectiveFrom: "2026-05-18",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "解釋令述明「現行為按租賃收入之43％計算」，但未指定適用所得年度；115 年度專屬標準公告尚未查得，本工具以 43% 暫估並標示待查證，不宣稱已取得年度正式公告。",
    summary: "一般出租未能提出費用證明者，按租金收入 43% 計算必要損耗及費用（現行標準，暫估）。",
  },
  {
    id: "income-tax-brackets-115",
    law: "財政部公告 115 年度綜合所得稅免稅額、扣除額及課稅級距",
    article: "綜合所得稅課稅級距",
    url: "https://www.dot.gov.tw/singlehtml/ch26?cntId=cf5db69f558d42409aa56c70838e8802",
    effectiveFrom: "2025-11-27",
    incomeYear: 2026,
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "所得年度 115 年（2026），116 年（2027）5 月申報適用（官方頁已確認）。級距金額載於該公告附件 PDF（一覽表、速算公式），本次未能直接讀取附件；金額以累進差額自我驗算一致並與兩處以上整理交叉核對。請人工點開附件逐字確認。",
    summary: "0–61 萬 5%；61–138 萬 12%（累進差額 42,700）；138–277 萬 20%（153,100）；277–519 萬 30%（430,100）；519 萬以上 40%（949,100）。",
  },
  {
    id: "phase345-repair",
    law: "社會住宅包租代管第三期至第五期計畫執行要點（114.8.27 生效）",
    article: "第六點第一款、第三十六點、附表三（住宅出租修繕獎勵費）",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    effectiveFrom: "2025-08-27",
    phase: "3–5",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "每年以實際修繕金額核計，逐年申請，最長三年。換居戶（私換私）不得重複申請一般戶／弱勢戶獎勵費。臺北市另對 65 歲以上長者承租電梯大樓或一樓物件加碼每年最高 1,500 元（市府自籌）。",
    summary:
      "第三、四期：包租、代租每年最高 1 萬元。第五期：包租一般戶 1 萬、包租弱勢戶 1.5 萬、代租一般戶 8 千、代租弱勢戶 1 萬；換居包租 3 萬、換居代租 1 萬（每年）。",
  },
  {
    id: "phase345-insurance",
    law: "社會住宅包租代管第三期至第五期計畫執行要點",
    article: "第六點第四款、第三十八點、第三十六點第三款第六目",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3–5",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "包租案應投保（切結或保險業不受理除外）；代租案比照包租案上限。須含特殊事故房屋跌價補償保險、住宅火險及地震基本保險。",
    summary: "居家安全相關保險費每屋每年最高 3,500 元，核實補助。",
  },
  {
    id: "phase345-notary",
    law: "社會住宅包租代管第三期至第五期計畫執行要點",
    article: "第六點第三款、第三十七點、附表四（公證費）",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3–5",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions:
      "包租契約不補助。轉租契約（業者與房客）及代租案租賃契約（房東與房客）可補助；代租契約載明不公證視同放棄。包租案房東不是轉租契約當事人，故本工具不列入房東現金流。三年上限依租賃住宅計算。",
    summary: "第五期雙北依契約租期：1 年內 4,500 元、1–2 年 9,000 元、2–3 年 13,500 元；三年合計最高 13,500 元。第三、四期每次最高 4,500 元。",
  },
  {
    id: "phase345-rent-cap",
    law: "社會住宅包租代管第三期至第五期計畫執行要點",
    article: "第八點、第十四點",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "3–5",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "簽約租金須依地方主管機關評定之市場租金，並無條件捨去至百位數；車位、水電瓦斯、管理費不得計入。",
    summary: "市場租金上限：臺北市 39,000 元、新北市 35,000 元（每月）。",
  },
  {
    id: "suite-rent-cap",
    law: "雙北社會住宅包租代管計畫公告（套房／分租套房）",
    article: "套房租金上限",
    url: "（未取得官方原文）",
    cities: ["tpe", "ntpc"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "執行要點第八點未區分整層與套房；網站舊版曾寫套房新北 21,000、台北 24,000，尚未找到官方依據。",
    summary: "執行要點與中央版均無套房專屬上限；21,000／24,000 不作資格排除，套房只套用縣市上限並標示待查證。",
  },
  {
    id: "plan-central-hurc",
    law: "國家住宅及都市更新中心社會住宅包租代管（中央版）第三期至第五期計畫執行要點",
    article: "全文 50 點（114.9.30 核定）；第三十六點第一款第六目（代租保險比照包租）",
    url: "https://www.hurc.org.tw/hurc/docDetail?doc_id=1275&pid=81&uid=132",
    effectiveFrom: "2025-09-30",
    phase: "3–5",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "中央版適用住都中心辦理之縣市；雙北為地方政府辦理之地方版，不得混用中央版補助。",
    summary: "代租案投保居家安全保險者，補助上限與投保規定比照包租案（每屋每年 3,500 元）；無套房專屬租金上限。",
  },
  {
    id: "plan-tpe-local",
    law: "臺北市社會住宅包租代管第 5 期計畫內容（地方版）",
    article: "三費補助、長者加碼",
    url: "https://udd.gov.taipei/events/eg4jnku-21042",
    phase: "5",
    cities: ["tpe"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "官方頁：保險費適用包租包管方案、公證費（房東端）適用代租代管方案；未列一般修繕金額。出租予 65 歲以上弱勢長者之電梯大樓或一樓物件，修繕每年加碼最高 1,500 元。",
    summary: "臺北市地方版：保險補助限包租；房東公證補助限代租；長者加碼修繕 1,500 元／年。",
  },
  {
    id: "plan-ntpc-local",
    law: "新北市社會住宅包租代管計畫（地方版）官方說明",
    article: "房東補助與租稅優惠",
    url: "https://wedid.ntpc.gov.tw/Governance/Detail/4kdqlJ2ZlQje",
    cities: ["ntpc"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "官方頁列修繕每年每處 1 萬元、保險每年每屋最高 3,500 元、公證每年每件最高 4,500 元，未區分包租／代管、一般／弱勢、第五期租期級距；與內政部執行要點第五期附表不一致處待新北市城鄉局確認。",
    summary: "新北市官方頁：修繕 1 萬／年、保險 3,500／年、公證 4,500／件；房屋稅比照自用、地價稅減徵 80%、綜所稅 15,000 免稅超過部分 60%。",
  },
  {
    id: "plan-nlma",
    law: "內政部國土管理署 社會住宅包租代管第三期至第五期計畫執行要點",
    article: "法規頁",
    url: "https://www.nlma.gov.tw/ch/legislation/law%26regunu/7239",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: false,
    exceptions: "國土署頁面需 JavaScript，本次無法讀取內容；要點條文改以臺北市都發局轉載之 114.8.27 發布版 PDF 核對。",
    summary: "內政部版執行要點（114.8.27 發布生效）。",
  },
  {
    id: "tpe-operators-2026",
    law: "臺北市政府都市發展局 最新消息：本府社會住宅包租代管第5期計畫業者為何？",
    article: "業者名單（2026-05-29）",
    url: "https://leasing-and-management.udd.gov.taipei/news/70",
    effectiveFrom: "2026-05-29",
    phase: "5",
    cities: ["tpe"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "臺北市分兩類：市府自辦（3 家租屋服務事業）與國家住宅及都市更新中心委託臺北市租賃公會辦理（12 家）。透過後者加入者逕洽住都中心，適用中央版。網站經營者 2026-11-28 確認：其協助之臺北市、新北市社宅案件均屬中央版（新北部分為經營者確認，非官方公告）。",
    summary: "臺北市第 5 期業者分市府自辦與住都中心委託兩類；後者屬中央版。",
  },
  {
    id: "one-address-no-sublet",
    law: "國家住宅及都市更新中心社會住宅包租代管（中央版）第三期至第五期計畫執行要點",
    article: "第九點第三款第 3 目",
    url: "https://www.hurc.org.tw/hurc/docDetail?doc_id=1275&pid=81&uid=132",
    phase: "3–5",
    cities: ["all"],
    checkedOn: "2026-11-28",
    confirmed: true,
    exceptions: "內政部版要點同旨（國土署頁面本次無法讀取，以中央版原文為據）。合法獨立門牌套房仍可依資格評估。",
    summary: "應以一門牌為一租賃住宅出租，不得分租；分租套房不適用社宅包租代管。",
  },
];

export const findSource = (id: string) => LEGAL_SOURCES.find((s) => s.id === id);
