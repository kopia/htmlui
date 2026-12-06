import axios from "axios";
import React, { Component } from "react";
import Button from "react-bootstrap/Button";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import { useNavigate, useLocation } from "react-router";
import { handleChange } from "../forms";
import { PolicyEditor } from "../components/policy-editor/PolicyEditor";
import { SnapshotEstimation } from "../components/SnapshotEstimation";
import { RequiredDirectory } from "../forms/RequiredDirectory";
import { CLIEquivalent } from "../components/CLIEquivalent";
import { sourceQueryStringParams } from "../utils/policyutil";
import { errorAlert, redirect } from "../utils/uiutil";
import { GoBackButton } from "../components/GoBackButton";
import PropTypes from "prop-types";

class SnapshotCreateInternal extends Component {
  constructor() {
    super();
    this.state = {
      path: "",
      estimateTaskID: null,
      estimateTaskVisible: false,
      lastEstimatedPath: "",
      policyEditorVisibleFor: "n/a",
      localUsername: null,
      policyWriteInProgress: false,
    };

    this.policyEditorRef = React.createRef();
    this.handleChange = handleChange.bind(this);
    this.estimate = this.estimate.bind(this);
    this.snapshotNow = this.snapshotNow.bind(this);
    this.maybeResolveCurrentPath = this.maybeResolveCurrentPath.bind(this);
    this.setPolicyWriteInProgress = this.setPolicyWriteInProgress.bind(this);
  }

  componentDidMount() {
    axios
      .get("/api/v1/sources")
      .then((result) => {
        this.setState({
          localUsername: result.data.localUsername,
          localHost: result.data.localHost,
        });
      })
      .catch((error) => {
        redirect(error);
      });
  }

  maybeResolveCurrentPath(lastResolvedPath) {
    const currentPath = this.state.path;

    if (lastResolvedPath !== currentPath) {
      if (this.state.path) {
        axios
          .post("/api/v1/paths/resolve", { path: currentPath })
          .then((result) => {
            if (this.state.path !== currentPath) {
              return;
            }

            this.setState({
              lastResolvedPath: currentPath,
              resolvedSource: result.data.source,
            });
          })
          .catch((error) => {
            if (this.state.path === currentPath) {
              redirect(error);
            }
          });
      } else {
        this.setState({
          lastResolvedPath: currentPath,
          resolvedSource: "",
        });

        this.maybeResolveCurrentPath(currentPath);
      }
    }
  }

  componentDidUpdate() {
    this.maybeResolveCurrentPath(this.state.lastResolvedPath);

    if (this.state.estimateTaskVisible && this.state.lastEstimatedPath !== this.state.resolvedSource.path) {
      // oxlint-disable-next-line react/no-did-update-set-state -- guarded by condition, cannot loop
      this.setState({
        estimateTaskVisible: false,
      });
    }
  }

  estimate(e) {
    e.preventDefault();

    if (!this.state.resolvedSource.path) {
      return;
    }

    const pe = this.policyEditorRef.current;
    if (!pe) {
      return;
    }

    try {
      let req = {
        root: this.state.resolvedSource.path,
        maxExamplesPerBucket: 10,
        policyOverride: pe.getAndValidatePolicy(),
      };

      axios
        .post("/api/v1/estimate", req)
        .then((result) => {
          this.setState((state) => ({
            lastEstimatedPath: state.resolvedSource.path,
            estimateTaskID: result.data.id,
            estimatingPath: result.data.description,
            estimateTaskVisible: true,
            didEstimate: false,
          }));
        })
        .catch((error) => {
          errorAlert(error);
        });
    } catch (e) {
      errorAlert(e);
    }
  }

  setPolicyWriteInProgress(policyWriteInProgress) {
    this.setState({ policyWriteInProgress });
  }

  snapshotNow(e) {
    e.preventDefault();

    if (this.state.policyWriteInProgress) {
      return;
    }

    if (!this.state.resolvedSource.path) {
      alert("Must specify directory to snapshot.");
      return;
    }

    const pe = this.policyEditorRef.current;
    if (!pe) {
      return;
    }

    try {
      const policy = pe.getAndValidatePolicy();
      this.setPolicyWriteInProgress(true);
      axios
        .post("/api/v1/sources", {
          path: this.state.resolvedSource.path,
          createSnapshot: true,
          policy,
        })
        .then((_result) => {
          this.props.navigate(-1);
        })
        .catch((error) => {
          errorAlert(error);

          this.setState({
            error,
            isLoading: false,
          });
        })
        .finally(() => this.setPolicyWriteInProgress(false));
    } catch (e) {
      errorAlert(e);
    }
  }

  render() {
    return (
      <>
        <Form.Group>
          <GoBackButton />
        </Form.Group>
        <br />
        <h4>New Snapshot</h4>
        <br />
        <Row>
          <Col>
            {RequiredDirectory(this, null, "path", {
              autoFocus: true,
              placeholder: "enter path to snapshot",
            })}
          </Col>
          <Col xs="auto">
            <Button
              data-testid="estimate-now"
              size="sm"
              disabled={!this.state.resolvedSource?.path}
              title="Estimate"
              variant="secondary"
              onClick={this.estimate}
            >
              Estimate
            </Button>
            <Button
              data-testid="snapshot-now"
              size="sm"
              disabled={!this.state.resolvedSource?.path || this.state.policyWriteInProgress}
              title="Snapshot Now"
              variant="primary"
              onClick={this.snapshotNow}
            >
              Snapshot Now
            </Button>
          </Col>
        </Row>
        {this.state.estimateTaskID && this.state.estimateTaskVisible && (
          <SnapshotEstimation taskID={this.state.estimateTaskID} hideDescription={true} showZeroCounters={true} />
        )}
        <br />
        {this.state.resolvedSource && (
          <Row>
            <Col xs={12}>
              <Form.Text>{this.state.resolvedSource ? this.state.resolvedSource.path : this.state.path}</Form.Text>
              <PolicyEditor
                key={sourceQueryStringParams(this.state.resolvedSource)}
                ref={this.policyEditorRef}
                embedded
                disableSave={this.state.policyWriteInProgress || this.state.lastResolvedPath !== this.state.path}
                onSavingChange={this.setPolicyWriteInProgress}
                host={this.state.resolvedSource.host}
                userName={this.state.resolvedSource.userName}
                path={this.state.resolvedSource.path}
              />
            </Col>
          </Row>
        )}
        <br />
        <CLIEquivalent
          command={`snapshot create ${this.state.resolvedSource ? this.state.resolvedSource.path : this.state.path}`}
        />
      </>
    );
  }
}

SnapshotCreateInternal.propTypes = {
  navigate: PropTypes.func,
  location: PropTypes.object,
};

export function SnapshotCreate(props) {
  const navigate = useNavigate();
  const location = useLocation();

  return <SnapshotCreateInternal navigate={navigate} location={location} {...props} />;
}
