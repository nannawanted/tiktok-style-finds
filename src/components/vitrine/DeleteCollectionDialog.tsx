import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTranslation } from "@/lib/i18n";

/**
 * Confirmation « Supprimer la collection ? » dans l'appli (comme Pinterest pour un tableau).
 * Remplace window.confirm, qui est bloqué sans message dans beaucoup de navigateurs de téléphone
 * (appli ajoutée à l'écran d'accueil, navigateur intégré d'Instagram ou de TikTok).
 */
export function DeleteCollectionDialog({
  name,
  onCancel,
  onConfirm,
}: {
  /** Nom de la collection à supprimer ; null = fenêtre fermée. */
  name: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={name !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("engage.deleteCollection")} : {name}
          </AlertDialogTitle>
          <AlertDialogDescription>{t("engage.deleteCollectionConfirm")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("dashboard.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t("dashboard.delete")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
