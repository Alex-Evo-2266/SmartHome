import { useTranslation } from "react-i18next";
import "./Loading.scss";

export const Loading = () => {
  const { t } = useTranslation();
  return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>{t("common.loading")}</p>
    </div>
  );
};
