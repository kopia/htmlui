import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";
export class SetupRepositoryServer extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["url"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("Server address"), "url", {
            autoFocus: true,
            placeholder: t("enter server URL (https://<host>:port)"),
          })}
        </Row>
        <Row>
          {OptionalField(this, t("Trusted server certificate fingerprint (SHA256)"), "serverCertFingerprint", {
            placeholder: t("enter trusted server certificate fingerprint printed at server startup"),
          })}
        </Row>
      </>
    );
  }
}

SetupRepositoryServer.propTypes = {
  initial: PropTypes.object,
};
