import { use } from "react";
import Col from "react-bootstrap/Col";
import Container from "react-bootstrap/Container";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import Tab from "react-bootstrap/Tab";
import Tabs from "react-bootstrap/Tabs";
import { NotificationEditor } from "../components/notifications/NotificationEditor";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import { t } from "../i18n";

/**
 * Class that exports preferences
 */
export function Preferences() {
  const { theme, bytesStringBase2, fontSize, setByteStringBase, setTheme, setFontSize } = use(UIPreferencesContext);

  return (
    <Tabs defaultActiveKey="appearance" id="preferences" className="mb-3">
      <Tab eventKey="appearance" title={t("Appearance")} id="tab-appearance">
        <Container fluid>
          <Row>
            <Form.Group as={Col} controlId="theme">
              <Form.Label className="required">{t("Theme")}</Form.Label>
              <select
                className="form-select form-select-sm"
                title={t("Select theme")}
                id="themeSelector"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="light">{t("light")}</option>
                <option value="dark">{t("dark")}</option>
                <option value="pastel">{t("pastel")}</option>
                <option value="ocean">{t("ocean")}</option>
              </select>
            </Form.Group>
            <LanguageSwitcher />
            <Form.Group as={Col} controlId="appearance">
              <Form.Label className="required">{t("Appearance")}</Form.Label>
              <select
                className="form-select form-select-sm"
                title={t("Select font size")}
                id="fontSizeInput"
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value)}
              >
                <option value="fs-6">{t("small")}</option>
                <option value="fs-5">{t("medium")}</option>
                <option value="fs-4">{t("large")}</option>
              </select>
            </Form.Group>
            <Form.Group as={Col} controlId="byteRepresentation">
              <Form.Label className="required">{t("Byte representation")}</Form.Label>
              <select
                className="form-select form-select-sm"
                title={t("Select byte representation")}
                id="bytesBaseInput"
                value={bytesStringBase2}
                onChange={(e) => setByteStringBase(e.target.value)}
              >
                <option value="true">{t("Base-2 (KiB, MiB, GiB, TiB)")}</option>
                <option value="false">{t("Base-10 (KB, MB, GB, TB)")}</option>
              </select>
            </Form.Group>
          </Row>
        </Container>
      </Tab>
      <Tab eventKey="notifications" title={t("Notifications")} id="tab-notifications">
        <div className="tab-content-fix">
          <Container fluid>
            <NotificationEditor />
          </Container>
        </div>
      </Tab>
    </Tabs>
  );
}
