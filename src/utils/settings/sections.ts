import {
  IconAdjustments,
  IconDevices,
  IconFileText,
  IconLock,
  IconUserCircle,
  IconUserX,
} from "@tabler/icons-react";

export const SETTINGS_SECTIONS = [
  { key: "conta", label: "Conta", icon: IconUserCircle },
  { key: "preferencias", label: "Preferências", icon: IconAdjustments },
  { key: "privacidade", label: "Privacidade", icon: IconLock },
  { key: "aparelhos", label: "Aparelhos", icon: IconDevices },
  { key: "termos", label: "Termos e créditos", icon: IconFileText },
  { key: "excluir", label: "Excluir a conta", icon: IconUserX },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]["key"];
