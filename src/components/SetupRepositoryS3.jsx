import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { RequiredBoolean } from "../forms/RequiredBoolean";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";

export class SetupRepositoryS3 extends Component {
  constructor(props) {
    super();

    this.state = {
      doNotUseTLS: false,
      doNotVerifyTLS: false,
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["bucket", "endpoint", "accessKeyID", "secretAccessKey"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("Bucket"), "bucket", {
            autoFocus: true,
            placeholder: t("enter bucket name"),
          })}
          {RequiredField(this, t("Server Endpoint"), "endpoint", {
            placeholder: t("enter server address (e.g., s3.amazonaws.com)"),
          })}
          {OptionalField(this, t("Override Region"), "region", {
            placeholder: t("enter specific region (e.g., us-west-1) or leave empty"),
          })}
        </Row>
        <Row>
          {RequiredBoolean(this, t("Use HTTP connection (insecure)"), "doNotUseTLS")}
          {RequiredBoolean(this, t("Do not verify TLS certificate"), "doNotVerifyTLS")}
        </Row>
        <Row>
          {RequiredField(this, t("Access Key ID"), "accessKeyID", {
            placeholder: t("enter access key ID"),
          })}
          {RequiredField(this, t("Secret Access Key"), "secretAccessKey", {
            placeholder: t("enter secret access key"),
            type: "password",
          })}
          {OptionalField(this, t("Session Token"), "sessionToken", {
            placeholder: t("enter session token or leave empty"),
            type: "password",
          })}
        </Row>
        <Row>
          {OptionalField(this, t("Object Name Prefix"), "prefix", {
            placeholder: t("enter object name prefix or leave empty"),
          })}
        </Row>
      </>
    );
  }
}

SetupRepositoryS3.propTypes = {
  initial: PropTypes.object,
};
