import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";
export class SetupRepositoryAzure extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["container", "storageAccount"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("Container"), "container", {
            autoFocus: true,
            placeholder: t("enter container name"),
          })}
          {OptionalField(this, t("Object Name Prefix"), "prefix", {
            placeholder: t("enter object name prefix or leave empty"),
          })}
        </Row>
        <Row>
          {RequiredField(this, t("Storage Account"), "storageAccount", {
            placeholder: t("enter storage account name"),
          })}
          {OptionalField(this, t("Access Key"), "storageKey", {
            placeholder: t("enter secret access key"),
            type: "password",
          })}
        </Row>
        <Row>
          {OptionalField(this, t("Azure Storage Domain"), "storageDomain", {
            placeholder: t("enter storage domain or leave empty for default 'blob.core.windows.net'"),
          })}
          {OptionalField(this, t("SAS Token"), "sasToken", {
            placeholder: t("enter secret SAS Token"),
            type: "password",
          })}
        </Row>
      </>
    );
  }
}

SetupRepositoryAzure.propTypes = {
  initial: PropTypes.object,
};
