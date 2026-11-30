import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Box from "@mui/material/Box";
import { FileCode2, Search } from "lucide-react";

type Chunk = {
  path: string;
  startLine: number;
  endLine: number;
  text: string;
};

type Analysis = {
  owner: string;
  repo: string;
  branch: string;
  commit: string;
  fileCount: number;
  chunks: Chunk[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAnalysis(value: unknown): value is Analysis {
  return (
    isRecord(value) &&
    typeof value.owner === "string" &&
    typeof value.repo === "string" &&
    typeof value.branch === "string" &&
    typeof value.commit === "string" &&
    typeof value.fileCount === "number" &&
    Array.isArray(value.chunks) &&
    value.chunks.every(
      (chunk: unknown) =>
        isRecord(chunk) &&
        typeof chunk.path === "string" &&
        typeof chunk.startLine === "number" &&
        typeof chunk.endLine === "number" &&
        typeof chunk.text === "string",
    )
  );
}

const fieldStyle = {
  width: "100%",
  minWidth: 0,
  padding: "10px 12px",
  border: "1px solid #34415b",
  borderRadius: "8px",
  background: "#0b1220",
  color: "#e8ecf7",
  direction: "ltr",
};

export default function RepositoryAnalyzer() {
  const [owner, setOwner] = useState("");
  const [repo, setRepo] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const files = useMemo(() => {
    const groups = new Map<string, Chunk[]>();
    for (const chunk of result?.chunks ?? []) {
      const group = groups.get(chunk.path);
      if (group) group.push(chunk);
      else groups.set(chunk.path, [chunk]);
    }
    return Array.from(groups);
  }, [result]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const response = await fetch(
        `${apiUrl.replace(/\/$/, "")}/repositories/analyze`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ owner: owner.trim(), repo: repo.trim() }),
        },
      );
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error(`השרת החזיר תשובה לא תקינה (HTTP ${response.status}).`);
      }
      if (!response.ok) {
        const detail =
          isRecord(payload) && typeof payload.message === "string"
            ? payload.message
            : `HTTP ${response.status}`;
        throw new Error(`הניתוח נכשל: ${detail}`);
      }
      if (!isAnalysis(payload))
        throw new Error("השרת החזיר תוצאות בפורמט לא תקין.");
      setResult(payload);
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "לא ניתן להתחבר לשרת. ודא שה־backend פועל וכתובת ה־API נכונה."
          : caught instanceof Error
            ? caught.message
            : "הניתוח נכשל באופן לא צפוי.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ marginTop: "24px" }}>
      <Box
        component="p"
        sx={{ color: "#aab4ca", fontSize: "12px", lineHeight: 1.7 }}
      >
        הזן repository ציבורי ב־GitHub כדי לראות כיצד הקוד מחולק לקטעים. התוצאות
        אינן נשמרות ועדיין אינן מחוברות לצ׳אט.
      </Box>
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "end",
          gap: "12px",
          padding: "17px",
          border: "1px solid #293650",
          borderRadius: "12px",
          background: "#101a2b",
        }}
      >
        <Box
          component="label"
          sx={{ flex: "1 1 190px", color: "#aab4ca", fontSize: "12px" }}
        >
          שם בעלים (owner)
          <Box
            component="input"
            sx={{ ...fieldStyle, marginTop: "6px" }}
            value={owner}
            onChange={(event) => setOwner(event.target.value)}
            placeholder="lukeed"
            required
            maxLength={39}
            disabled={loading}
          />
        </Box>
        <Box
          component="label"
          sx={{ flex: "1 1 190px", color: "#aab4ca", fontSize: "12px" }}
        >
          שם repository
          <Box
            component="input"
            sx={{ ...fieldStyle, marginTop: "6px" }}
            value={repo}
            onChange={(event) => setRepo(event.target.value)}
            placeholder="clsx"
            required
            maxLength={100}
            disabled={loading}
          />
        </Box>
        <Box
          component="button"
          type="submit"
          disabled={loading || !owner.trim() || !repo.trim()}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "7px",
            minHeight: "40px",
            padding: "0 17px",
            border: 0,
            borderRadius: "8px",
            background: "#8b7cff",
            color: "#101426",
            fontWeight: 700,
            cursor: "pointer",
            "&:disabled": { opacity: 0.6 },
          }}
        >
          <Search size={16} /> {loading ? "מנתח..." : "נתח repository"}
        </Box>
      </Box>
      {loading && (
        <Box
          component="p"
          role="status"
          sx={{ color: "#aab4ca", fontSize: "12px" }}
        >
          קורא קבצים מ־GitHub ומחלק אותם לקטעים. הפעולה עשויה להימשך מעט.
        </Box>
      )}
      {error && (
        <Box
          component="p"
          role="alert"
          sx={{
            padding: "12px",
            border: "1px solid #703b50",
            borderRadius: "8px",
            color: "#ffbacb",
            background: "#2b1823",
            fontSize: "12px",
          }}
        >
          {error}
        </Box>
      )}
      {result && (
        <Box
          component="section"
          aria-label="תוצאות הניתוח"
          sx={{ marginTop: "24px" }}
        >
          <Box component="h2" sx={{ fontSize: "16px", margin: "0 0 8px" }}>
            תוצאות עבור{" "}
            <Box component="span" dir="ltr">
              {result.owner}/{result.repo}
            </Box>
          </Box>
          <Box component="p" sx={{ color: "#aab4ca", fontSize: "12px" }}>
            {result.fileCount} קבצים נותחו · {result.chunks.length} קטעים ·{" "}
            <Box component="span" dir="ltr">
              {result.branch} @ {result.commit.slice(0, 7)}
            </Box>
          </Box>
          <Box component="p" sx={{ color: "#8994ac", fontSize: "11px" }}>
            מוצגים קבצים שהחזירו קטעים; קבצים ריקים עשויים להיכלל במספר הקבצים
            אך לא ברשימה.
          </Box>
          {files.length === 0 && (
            <Box component="p" sx={{ color: "#aab4ca", fontSize: "12px" }}>
              לא נמצאו קטעי קוד בקבצים הנתמכים.
            </Box>
          )}
          {files.map(([path, chunks]) => (
            <Box
              component="details"
              key={path}
              sx={{
                marginTop: "10px",
                border: "1px solid #293650",
                borderRadius: "10px",
                background: "#101a2b",
                overflow: "hidden",
              }}
            >
              <Box
                component="summary"
                sx={{
                  cursor: "pointer",
                  padding: "12px",
                  color: "#dce2f1",
                  fontSize: "12px",
                  overflowWrap: "anywhere",
                }}
              >
                <FileCode2
                  size={15}
                  style={{ verticalAlign: "middle", marginLeft: 6 }}
                />
                <Box component="span" dir="ltr">
                  {path}
                </Box>{" "}
                · {chunks.length} קטעים
              </Box>
              {chunks.map((chunk, index) => (
                <Box
                  key={`${chunk.startLine}-${index}`}
                  sx={{ borderTop: "1px solid #273149", padding: "12px" }}
                >
                  <Box
                    component="span"
                    sx={{ color: "#aab4ca", fontSize: "11px" }}
                  >
                    שורות {chunk.startLine}–{chunk.endLine}
                  </Box>
                  <Box
                    component="pre"
                    dir="ltr"
                    sx={{
                      overflow: "auto",
                      margin: "8px 0 0",
                      padding: "12px",
                      borderRadius: "7px",
                      background: "#0b1220",
                      color: "#d5dced",
                      textAlign: "left",
                      fontSize: "12px",
                      lineHeight: 1.6,
                    }}
                  >
                    <code>{chunk.text}</code>
                  </Box>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
