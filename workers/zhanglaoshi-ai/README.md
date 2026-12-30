# Cloudflare Worker `zhanglaoshi-ai` (đa dự án · Google Gemini)

Một Worker duy nhất phục vụ **nhiều game** trong hệ sinh thái `zhanglaoshi`:
- **MariMogu (`h3/b18h3.html`)** — tương thích ngược 100% màn 12–15 (`对`/`错` + tách từ `words`).
- **Đường băng HSK (`h4/b8h4.html`)** — chấm 3 Boss viết đoạn văn chuẩn **HSK 4**, thang **10 điểm** (đạt `>= 5/10`), phân tích **cốt truyện / liên kết ý câu / semantics / ngữ pháp**, **self-critique**, và **last_result** tự động **tô đậm tất cả từ vựng cho sẵn**.
- **Các game mới (`generic`)** — nhận tham số động an toàn (`taskType`, `hskLevel`, `keywords`, `minHanzi`, `maxHanzi`, `passScore`, `topic`) mà không cần triển khai Worker mới.
- **Phong Thần Bảng trực tuyến (`SCORES_DB` — Cloudflare D1 `zhanglaoshi-scores`)** — lưu và đồng bộ điểm của cả 13 game cho toàn lớp theo `playerId` + Tên & Lớp, tính điểm phía máy chủ (`GET /api/scores`, `POST /api/scores/sync`, `POST /api/scores/profile`).

> Thư mục `workers/` không bị script build trong `index.html` sao chép vào `dist/`.

## Cách 1 — Cập nhật trực tiếp trên Cloudflare Dashboard (nhanh nhất)
1. Mở Cloudflare Dashboard → **Workers & Pages** → chọn Worker `zhanglaoshi-ai`.
2. Chọn **Edit code**, xóa mã cũ và dán toàn bộ nội dung tệp [`worker.js`](./worker.js).
3. Bấm **Deploy**.
4. Vào **Settings → Variables and Secrets**:
   - Đảm bảo có Secret `GEMINI_API_KEY` (loại **Encrypted / Secret**).
   - (Tùy chọn) thêm biến `GEMINI_MODEL` (mặc định `gemini-helium`).
   - (Tùy chọn) thêm Secret `LOCAL_GRADE_CODE` nếu muốn chấm bài khi mở file `.html` trực tiếp qua `file://`.
   - (Tùy chọn) thêm biến `ALLOWED_ORIGINS` nếu có domain khác ngoài `https://zhanglaoshi.vercel.app`, preview Vercel `zhanglaoshi-*.vercel.app`, và `localhost`/`127.0.0.1`.
5. Kiểm tra nhanh bằng cách mở: `https://zhanglaoshi-ai.truongvinhtien1995.workers.dev/api/health`.

## Cách 2 — Triển khai bằng Wrangler CLI
```bash
cd workers/zhanglaoshi-ai
npx wrangler secret put GEMINI_API_KEY   # chỉ cần làm 1 lần nếu chưa có
npx wrangler deploy
```

## Contract JSON
### 1. MariMogu (`b18h3.html` — giữ nguyên)
`POST /api/grade`
```json
{ "level": 13, "keyword": "开账户", "sentence": "我想去银行开一个账户。", "submissionId": "mm_13_..." }
```
Phản hồi: `{ submissionId, level, verdict, correction, translation, comment, words }`.

### 2. Đường băng HSK (`b8h4.html` — 3 Boss HSK 4)
Worker khóa cứng bảng `SKY_BATTLE_BOSSES` phía máy chủ:
- Boss 1 (`level: 5`): `吻别`, `打听` · **20–80 chữ Hán** · đạt `>= 5/10`
- Boss 2 (`level: 10`): `活下去`, `回忆起`, `亲` · **30–80 chữ Hán** · đạt `>= 5/10`
- Boss 3 (`level: 15`): `初恋`, `不需记`, `梦中`, `使劲儿`, `吻别` · **50–80 chữ Hán** · đạt `>= 5/10`

`POST /api/grade` (hoặc `/api/grade-essay`, `/api/grade-boss`)
```json
{
  "game": "sky-battle",
  "taskType": "paragraph",
  "level": 5,
  "sentence": "毕业那天他和我吻别，后来我一直想打听他的消息，希望有机会再见面。",
  "submissionId": "sky_5_..."
}
```
Phản hồi chính:
- `score` (`0..10`, làm tròn `0.5`), `maxScore: 10`, `passScore: 5`, `passed: boolean`, `verdict: "对" | "错"`
- `criteria`: `{ vocabulary, storyline, cohesion, semantics, grammar }` (tối đa `2.5 + 2.0 + 2.0 + 1.5 + 2.0 = 10`)
- `summary_vi`, `analysis`: `{ storyline_vi, cohesion_vi, semantics_vi, grammar_vi }`
- `draft_revision`, `self_critique`, `last_result` (đã qua hậu kiểm `ensureBoldKeywords` tô đậm `**từ**`), `last_result_hanzi`, `last_result_vi`

### 3. Game mới khác (`generic`)
```json
{
  "game": "b9h4",
  "taskType": "paragraph",
  "hskLevel": 4,
  "level": 1,
  "keywords": ["虽然", "但是"],
  "minHanzi": 25,
  "maxHanzi": 70,
  "passScore": 5,
  "topic": "Chủ đề tùy chọn",
  "sentence": "...",
  "submissionId": "b9_1_..."
}
```
Hoặc đặt `taskType: "sentence"` để chấm câu đơn (`对`/`错` + `correction` + `translation` + `comment` + `words`).
