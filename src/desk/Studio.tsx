import {
  AudioLines,
  ChartNoAxesCombined,
  Cloud,
  Flower2,
  PanelsTopLeft,
  BookOpenText,
} from "lucide-react";
import { Modal } from "../ui";
import { useSync } from "../sync/client";
import { useAmbience } from "./ambience";
import { useSharing } from "./state";
import { hideTool, showTool, useDeskTool, type DeskTool } from "./tools";
import { Mixer } from "./Mixer";
import { PresetPanel } from "./PresetPanel";
import { Garden } from "./GardenPanel";
import { FocusAnalytics } from "./FocusAnalytics";
import { Journal } from "./Journal";
import { BookSync } from "./BookSync";

const tools = {
  presets: { icon: PanelsTopLeft, name: "Workspace Presets", label: "Bộ mẫu" },
  ambient: { icon: AudioLines, name: "Ambient Mixer", label: "Âm nền" },
  analytics: {
    icon: ChartNoAxesCombined,
    name: "Focus Analytics",
    label: "Thống kê",
  },
  garden: { icon: Flower2, name: "Pixel Garden", label: "Vườn" },
  journal: { icon: BookOpenText, name: "Nhật ký làm việc", label: "Nhật ký" },
  sync: { icon: Cloud, name: "Đồng bộ sổ tay", label: "Đồng bộ" },
};
export function StudioDock() {
  const active = useAmbience((s) => s.active);
  const sharing = useSharing((s) => s.enabled);
  const error = useSync((s) => s.error);
  return (
    <div role="navigation" className="dt-dock" aria-label="Công cụ Focus">
      {(Object.keys(tools) as DeskTool[]).map((key) => {
        const { icon: Icon, name, label } = tools[key];
        return (
          <button
            key={key}
            title={name}
            aria-label={name}
            aria-haspopup="dialog"
            data-tool={key}
            data-active={key === "ambient" ? active : key === "sync" && sharing}
            data-error={key === "sync" && sharing && !!error}
            onClick={() => showTool(key)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
export function StudioPanel({ openSync }: { openSync: () => void }) {
  const key = useDeskTool((s) => s.panel);
  if (!key) return null;
  const { icon: Icon, name } = tools[key];
  return (
    <Modal
      key={key}
      title={name}
      close={hideTool}
      className={"dt-panel dt-panel-" + key}
      titleExtra={<Icon aria-hidden size={21} />}
    >
      {key === "presets" ? (
        <PresetPanel />
      ) : key === "ambient" ? (
        <Mixer />
      ) : key === "garden" ? (
        <Garden />
      ) : key === "analytics" ? (
        <FocusAnalytics />
      ) : key === "journal" ? (
        <Journal />
      ) : (
        <BookSync
          connect={() => {
            hideTool();
            openSync();
          }}
        />
      )}
    </Modal>
  );
}
