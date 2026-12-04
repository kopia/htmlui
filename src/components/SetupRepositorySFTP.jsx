import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields, stateProperty } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { OptionalNumberField } from "../forms/OptionalNumberField";
import { RequiredBoolean } from "../forms/RequiredBoolean";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";

function hasExactlyOneOf(component, names) {
  let count = 0;

  for (let i = 0; i < names.length; i++) {
    if (stateProperty(component, names[i])) {
      count++;
    }
  }

  return count === 1;
}

export class SetupRepositorySFTP extends Component {
  constructor(props) {
    super();

    this.state = {
      port: 22,
      validated: false,
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    this.setState({
      validated: true,
    });

    if (!validateRequiredFields(this, ["host", "port", "username", "path"])) {
      return false;
    }

    if (this.state.externalSSH) {
      return true;
    }

    if (!hasExactlyOneOf(this, ["password", "keyfile", "keyData"])) {
      return false;
    }

    if (!hasExactlyOneOf(this, ["knownHostsFile", "knownHostsData"])) {
      return false;
    }

    return true;
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("Host"), "host", {
            autoFocus: true,
            placeholder: t("ssh host name (e.g., example.com)"),
          })}
          {RequiredField(this, t("User"), "username", {
            placeholder: t("user name"),
          })}
          {OptionalNumberField(this, t("Port"), "port", {
            placeholder: t("port number (e.g., 22)"),
          })}
        </Row>
        <Row>
          {RequiredField(this, t("Path"), "path", {
            placeholder: t("enter remote path to repository, e.g., '/mnt/data/repository'"),
          })}
        </Row>
        {!this.state.externalSSH && (
          <>
            <Row>
              {OptionalField(this, t("Password"), "password", {
                type: "password",
                placeholder: t("enter password"),
              })}
            </Row>
            <Row>
              {OptionalField(this, t("Path to key file"), "keyfile", {
                placeholder: t("enter path to the key file"),
              })}
              {OptionalField(this, t("Path to known_hosts File"), "knownHostsFile", {
                placeholder: t("enter path to the known_hosts file"),
              })}
            </Row>
            <Row>
              {OptionalField(
                this,
                t("Key Data"),
                "keyData",
                {
                  placeholder: t("paste contents of the key file"),
                  as: "textarea",
                  rows: 5,
                  isInvalid:
                    this.state.validated &&
                    !this.state.externalSSH &&
                    !hasExactlyOneOf(this, ["password", "keyfile", "keyData"]),
                },
                null,
                t("One of {a}, {b} or {c} is required.", {
                  a: t("Password"),
                  b: t("Key File"),
                  c: t("Key Data"),
                }),
              )}
              {OptionalField(
                this,
                t("Known Hosts Data"),
                "knownHostsData",
                {
                  placeholder: t("paste contents of the known_hosts file"),
                  as: "textarea",
                  rows: 5,
                  isInvalid:
                    this.state.validated &&
                    !this.state.externalSSH &&
                    !hasExactlyOneOf(this, ["knownHostsFile", "knownHostsData"]),
                },
                null,
                t("Either {a} or {b} is required, but not both.", {
                  a: t("Known Hosts File"),
                  b: t("Known Hosts Data"),
                }),
              )}
            </Row>
            <hr />
          </>
        )}
        {RequiredBoolean(
          this,
          t("Launch external password-less SSH command"),
          "externalSSH",
          t(
            "By default Kopia connects to the server using internal SSH client which supports limited options. Alternatively it may launch external password-less SSH command, which supports additional options, but is generally less efficient than the built-in client.",
          ),
        )}
        {this.state.externalSSH && (
          <>
            <Row>
              {OptionalField(this, t("SSH Command"), "sshCommand", {
                placeholder: t("provide enter passwordless SSH command to execute (typically 'ssh')"),
              })}
              {OptionalField(this, t("SSH Arguments"), "sshArguments", {
                placeholder: t("enter SSH command arguments ('user@host -s sftp' will be appended automatically)"),
              })}
            </Row>
          </>
        )}
      </>
    );
  }
}

SetupRepositorySFTP.propTypes = {
  initial: PropTypes.object,
};
