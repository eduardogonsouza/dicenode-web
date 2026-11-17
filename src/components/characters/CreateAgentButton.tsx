import { Menu } from "@base-ui/react/menu";
import { IconChevronDown, IconFileImport, IconPlus, IconWand } from "@tabler/icons-react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "@/components/Button";
import { withCampaign } from "@/utils/campaigns/scope";
import menu from "@/styles/components.module.scss";
import styles from "@/styles/characters.module.scss";

interface CreateAgentButtonProps {
  campaignId: string | null;
  label: string;
  onImport: () => void;
}

export function CreateAgentButton({ campaignId, label, onImport }: CreateAgentButtonProps) {
  const navigate = useNavigate();
  const wizard = withCampaign("/fichas/nova", campaignId);
  return (
    <span className={styles.createAgent}>
      <Link to={wizard} className={buttonClass("ink")}>
        <IconPlus aria-hidden="true" />
        {label}
      </Link>
      <Menu.Root>
        <Menu.Trigger
          className={`${buttonClass("ink")} ${styles.createAgentMore}`}
          aria-label="Outras formas de criar o agente"
        >
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            side="bottom"
            align="end"
            sideOffset={6}
            className={menu.optionsMenuPositioner}
          >
            <Menu.Popup className={`${menu.optionsMenuPopup} ${styles.createAgentMenu}`}>
              <Menu.Item className={styles.createAgentOption} onClick={() => void navigate(wizard)}>
                <IconWand aria-hidden="true" />
                <b>Montar do zero</b>
                <span>Passo a passo: origem, classe, atributos e perícias.</span>
              </Menu.Item>
              <Menu.Item className={styles.createAgentOption} onClick={onImport}>
                <IconFileImport aria-hidden="true" />
                <b>Importar do C.R.I.S.</b>
                <span>Cole o link de uma ficha pública. Você confere tudo antes de criar.</span>
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </span>
  );
}
