import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { RequiredField } from "../forms/RequiredField";
import { OptionalField } from "../forms/OptionalField";
import PropTypes from "prop-types";
import { t } from "../i18n";

export class SetupRepositoryB2 extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["bucket", "keyId", "key"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("B2 Bucket"), "bucket", {
            autoFocus: true,
            placeholder: t("enter bucket name"),
          })}
        </Row>
        <Row>
          {RequiredField(this, t("Key ID"), "keyId", {
            placeholder: t("enter application or account key ID"),
          })}
          {RequiredField(this, t("Key"), "key", {
            placeholder: t("enter secret application or account key"),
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

SetupRepositoryB2.propTypes = {
  initial: PropTypes.object,
};
