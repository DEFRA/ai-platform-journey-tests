ai-platform-journey-tests

The template to create a service that runs WDIO tests against an environment.

- [Local](#local)
  - [Requirements](#requirements)
    - [Node.js](#nodejs)
  - [Setup](#setup)
  - [Running local tests](#running-local-tests)
  - [Debugging local tests](#debugging-local-tests)
- [Production](#production)
  - [Debugging tests](#debugging-tests)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Local Development

### Requirements

#### Node.js

Please install [Node.js](http://nodejs.org/) `>= v20` and [npm](https://nodejs.org/) `>= v9`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
nvm use
```

### Setup

Install application dependencies:

```bash
npm install
```

### Running local tests

Start application you are testing on the url specified in `baseUrl` [wdio.local.conf.js](wdio.local.conf.js)

```bash
npm run test:local
```

Specs are split into `test/specs/pre-signin/` (no sign-in needed, safe to run against anything)
and `test/specs/post-signin/` (drives the real Entra ID login, so needs a frontend connected to a
real tenant plus a dedicated test account). To run the post-signin spec, copy
[.env.local.example](.env.local.example) to `.env.local` (git-ignored, never commit real values)
and fill in:

```
JOURNEY_TEST_USER_EMAIL=<test account email>
JOURNEY_TEST_USER_PASSWORD=<test account password>
```

```bash
npm run test:local
```

To run the post-signin specs without a real tenant, start the frontend with its mock OpenID
provider (`npm run dev:mock-oidc` and `OIDC_MOCK_ISSUER_URL`, see the frontend README), the backend
with `TENANT_ORCHESTRATOR=mock` and `PORTAL_AUTH_MOCK_ISSUER_URL`, and set
`JOURNEY_TEST_SIGN_IN=mock`. The mock signs in one fixed user at once, so no test account is needed:

```bash
JOURNEY_TEST_SIGN_IN=mock npx wdio run wdio.local.conf.js --spec test/specs/post-signin/environments.e2e.js
```

`environments.e2e.js` (Environments and deployments) creates its own two teams each run (names carry
a time stamp), deploys a model to one, deploys with `[mock:checks-failed]` in the purpose to the other,
and changes limits, so the backend must offer a team model in `JOURNEY_TEST_ENVIRONMENT` (default
`infradev`; the model is `JOURNEY_TEST_TEAM_MODEL_SLUG`, default `gpt-4o`, shown as
`JOURNEY_TEST_TEAM_MODEL_NAME`, default `GPT-4o`). The `[mock:...]` markers only work with
`TENANT_ORCHESTRATOR=mock`, so that test only runs with `JOURNEY_TEST_SIGN_IN=mock` (the local stack).

`credential-flow.e2e.js` checks that Personal access shows the renewal cap the backend holds. Set
`JOURNEY_TEST_RENEWAL_CAP` to the environment's `RESEARCH_RENEWAL_CAP` (default `3`, the backend's
default), so a hard-coded or stale value in the frontend fails the test.

### B28 team-request journeys

`test/specs/post-signin/team-request/` holds the journeys for asking for models
(B28, asynchronous GitOps operations): several models in one request, progress
with and without script, and a request that fails its checks or its deploy.
They are opt-in: they skip unless `JOURNEY_TEST_TEAM_SLUG` is set, so a Portal
run never requests models by accident. See [.env.local.example](.env.local.example)
for the variables.

- The failure journeys also need `JOURNEY_TEST_MOCK_ORCHESTRATOR=true`. They put
  `[mock:checks-failed]` or `[mock:deploy-failed]` in the request's purpose, which
  only the backend's mock orchestrator (`TENANT_ORCHESTRATOR=mock`) honours.
- The no-script journey opens a second Chrome session with script blocked and
  carries the sign-in cookies over, because Entra's sign-in needs script. It
  needs a browser server that allows two sessions at once: `compose.yml` sets
  `SE_NODE_MAX_SESSIONS=2` for Selenium, and on BrowserStack it needs two
  parallel sessions on the plan (the second reuses the runner's user, key and
  `bstack:options`).
- Every journey needs models the team does not have yet, so run against a fresh
  database (as compose does) or a fresh team.

To run against images built from local branches, use the override file:

```bash
docker compose -f compose.yml -f compose.local.yml up --wait -d
```

Note that the compose frontend has no real Entra tenant, so the sign-in step
cannot complete there; these journeys need a frontend that can sign a test user
in (a deployed environment, or the frontend's `dev:mock-oidc` provider).

### Platform Admin journeys (`test/specs/post-signin/admin/`)

`access`, `teams`, `members`, `audit` and `no-script` cover the Admin area: who can use it, finding and opening a
team, adding and removing members, the audit log, and the search forms with script switched off. `deployments`,
`credentials` and `team-lifecycle` cover the Team deployments tab (the list with its environment tabs and filters, a
deployment's health, Reconcile and Retry), Disable and Enable credentials, revoking one client secret, and Disable
team and Enable team with what a team member then sees, each with the audit rows it leaves. `platform-deploy` covers
the Platform deployments tab: the release each environment runs, choosing a release (prefilled with the current one,
Show more releases), upgrading Infradev and following it to Deployed, Deploy off while one is open, a rollback that
needs a reason, a deployment the checks refuse (no Try again), and who is refused. It needs the backend's mock
orchestrator, whose fixture serves Infradev on v0.14.0 and ten releases, and it forgets the platform deployments
earlier runs made (`clearPlatformDeployments`, only the `platform` pin operations in the local MongoDB). They run only with
`JOURNEY_TEST_SIGN_IN=mock` (otherwise they are skipped) because they set up what the portal pages cannot:

- The mock signs in one person, so "a person who is not a Platform Admin" is that same person with the
  `platform-admin` role taken away. The harness (`test/support/mock-stack.js`) adds or removes the role
  in the **local** MongoDB, then signs in again; it refuses to run
  unless `JOURNEY_TEST_SIGN_IN=mock`. It never touches a deployed environment. It also marks a team Pending
  removal, the one state no page makes yet (Delete team is deferred): a team is disabled and enabled through the
  Platform Admin's own pages (`test/support/team-lifecycle.js`).
- Teams, deployments and client secrets are made through the portal's own pages (`test/support/deployments.js`
  deploys a model in the environment, the mock orchestrator ends it as the purpose says, and adds a client secret).
  The backend must run with `TENANT_ORCHESTRATOR=mock` and `PROVISIONING_MODE=mock`: with a live provisioning mode a
  deployment waits on real Azure checks and never finishes. `JOURNEY_TEST_ENVIRONMENT` (default `infradev`) and
  `JOURNEY_TEST_ENVIRONMENT_LABEL` (default `Development`, what the portal calls it) name the environment.
- The models the journeys deploy must be offered to a team in that environment. The backend's file catalogue
  (`src/common/seed/models.seed.json`) lists its models for `sandbox` only, and `gpt-5-nano` for research only, so
  `infradev` has no team model until the database says so. After the backend has started (every start re-syncs the
  catalogue and undoes this), add `infradev` to each eligible model's `environments`, and give `gpt-5-nano` the
  `team` tier (`tiers`, `skus.0.tiers`) and `skus.0.regions: ['uksouth']`, in the backend's database. The backend caches
  the model list for five minutes, so start a run only after that has passed. `deployments` deploys `gpt-5-nano`;
  the other specs deploy `gpt-4o`.
- `JOURNEY_TEST_MONGO_URI` (default `mongodb://127.0.0.1:27017/`) and `JOURNEY_TEST_MONGO_DATABASE`
  (default `ai-platform-backend-api`) point at the database the backend under test uses. Set the
  database when the backend is started with its own `MONGO_DATABASE`. `JOURNEY_TEST_MOCK_OID` is the
  mock person's object ID if the mock provider is started with another.
- The backend must trust the mock provider (`PORTAL_AUTH_MOCK_ISSUER_URL`). The backend's compose file
  leaves it empty unless you set it, so set it before `docker compose up`, or run the backend with Node
  against the same MongoDB.
- `JOURNEY_TEST_AUDIT_RETENTION_DAYS` is the backend's `AUDIT_RETENTION_DAYS` (default `30`).
- To run beside another stack on port 3000, start the mock provider with `MOCK_OIDC_PORT` and
  `MOCK_OIDC_REDIRECT_URI` (and `MOCK_OIDC_POST_LOGOUT_REDIRECT_URI`) for your frontend's port, the
  frontend with `APP_BASE_URL` and `OIDC_MOCK_ISSUER_URL`, the backend with the same
  `PORTAL_AUTH_MOCK_ISSUER_URL`, and pass `--baseUrl http://localhost:<frontend port>` to `wdio`.

```bash
JOURNEY_TEST_SIGN_IN=mock npx wdio run wdio.local.conf.js --spec "test/specs/post-signin/admin/*.e2e.js"
```

Each run creates its own teams (names carry a time stamp) and uses fictional people from the backend's
mock directory. The specs share one signed-in person and change their role, so run them one at a time
(`maxInstances: 1`, the default here). Give `--spec` one glob, as above: several `--spec` flags start a
worker for each, and two specs then fight over the role. Real Entra accounts for CDP dev are not set up yet.

On CDP Portal, the same split is selected via the `full`/`smoke` WDIO suites and the `PROFILE`
field on a manual test run (`smoke` = pre-signin only, `full` = both - see
[wdio.conf.js](wdio.conf.js)); the credentials there come from the Portal's per-environment
Secrets screen, not this file.

### Debugging local tests

```bash
npm run test:local:debug
```

## Production

### Running the tests

Tests are run from the CDP-Portal under the Test Suites section. Before any changes can be run, a new docker image must be built, this will happen automatically when a pull request is merged into the `main` branch.
You can check the progress of the build under the actions section of this repository. Builds typically take around 1-2 minutes.

The results of the test run are made available in the portal.

## Requirements of CDP Environment Tests

1. Your service builds as a docker container using the `.github/workflows/publish.yml`
   The workflow tags the docker images allowing the CDP Portal to identify how the container should be run on the platform.
   It also ensures its published to the correct docker repository.

2. The Dockerfile's entrypoint script should return exit code of 0 if the test suite passes or 1/>0 if it fails

3. Test reports should be published to S3 using the script in `./bin/publish-tests.sh`

## Running on GitHub

Alternatively you can run the test suite as a GitHub workflow.
Test runs on GitHub are not able to connect to the CDP Test environments. Instead, they run the tests agains a version of the services running in docker.
A docker compose `compose.yml` is included as a starting point, which includes the databases (mongodb, redis) and infrastructure (localstack) pre-setup.

Steps:

1. Edit the compose.yml to include your services.
2. Modify the scripts in docker/scripts to pre-populate the database, if required and create any localstack resources.
3. Test the setup locally with `docker compose up` and `npm run test:github`
4. Set up the workflow trigger in `.github/workflows/journey-tests`.

By default, the provided workflow will run when triggered manually from GitHub or when triggered by another workflow.

If you want to use the repository exclusively for running docker composed based test suites consider displaying the publish.yml workflow.

## BrowserStack

Two wdio configuration files are provided to help run the tests using BrowserStack in both a GitHub workflow (`wdio.github.browserstack.conf.js`) and from the CDP Portal (`wdio.browserstack.conf.js`).
They can be run from npm using the `npm run test:browserstack` (for running via portal) and `npm run test:github:browserstack` (from GitHib runner).
See the CDP Documentation for more details.

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government licence v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
