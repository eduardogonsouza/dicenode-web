import {
  IconAdjustments,
  IconDeviceDesktop,
  IconFileText,
  IconLock,
  IconUser,
} from "@tabler/icons-react";

export const SETTINGS_SECTIONS = [
  { key: "preferencias", label: "Preferências", icon: IconAdjustments },
  { key: "privacidade", label: "Privacidade", title: "Quem vê o quê", icon: IconLock },
  { key: "conta", label: "Conta", icon: IconUser },
  { key: "aparelhos", label: "Aparelhos", icon: IconDeviceDesktop },
  { key: "termos", label: "Termos e créditos", icon: IconFileText },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]["key"];
