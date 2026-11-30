import type { ReactNode } from "react";
import { memo } from "react";
import Box from "@mui/material/Box";
import { Activity } from "lucide-react";
import RepositoryAnalyzer from "../../RepositoryAnalyzer";

type WorkspacePageProps = {
  title: string;
  description: string;
  icon: ReactNode;
};

const WorkspacePage = memo(({
  title,
  description,
  icon,
}: WorkspacePageProps) => {
  return (
    <Box component="section" className="workspace-page" sx={{ width: "100%", maxWidth: "920px", alignSelf: "center", padding: "42px 32px", "@media (max-width: 700px)": { padding: "28px 17px" } }}>
      <Box sx={{ display: "grid", placeItems: "center", width: "42px", height: "42px", border: "1px solid #393d67", borderRadius: "12px", background: "#191b37", color: "#b8adff" }}>{icon}</Box>
      <Box component="h1" sx={{ margin: "16px 0 4px", color: "#f0f2fa", fontSize: "26px", fontWeight: 650, letterSpacing: "-0.03em", "@media (max-width: 700px)": { fontSize: "22px" } }}>{title}</Box>
      <Box component="p" sx={{ margin: 0, color: "#8994ac", fontSize: "12px" }}>{description}</Box>
      {title === "Repositories" ? (
        <RepositoryAnalyzer />
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "8px", padding: "17px", border: "1px solid #293650", borderRadius: "12px", background: "#101a2b", marginTop: "25px", color: "#a99eff" }}>
          <Activity size={20} />
          <Box component="strong" sx={{ color: "#e8ecf7", fontSize: "13px" }}>
            {title === "הגדרות" ? "ההעדפות שלך" : "השיחות האחרונות"}
          </Box>
          <Box component="span" sx={{ color: "#8994ac", fontSize: "11px" }}>
            {title === "הגדרות"
              ? "הגדרות נוספות יהיו זמינות לאחר חיבור לשרת."
              : "בחר שיחה מהסרגל כדי לפתוח אותה."}
          </Box>
        </Box>
      )}
    </Box>
  );
});

export default WorkspacePage;
