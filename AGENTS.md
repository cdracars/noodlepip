# Noodlepip

This is an original, MIT-licensed Expo app. Read README.md for product scope.

- Consult the Expo version in package.json and matching docs before changing SDK integrations: https://docs.expo.dev/versions/v58.0.0/. Use expo install to resolve native dependencies.
- Keep routes in src/app, shared UI in src/ui, and framework-independent rules in src/domain. Native folders are generated from app.json.
- Publish changes only after persistence succeeds. Failed or invalid reads preserve original bytes and block writes until recovery.
- Use original or compatible licensed content. Record provenance in docs/content.md; a code license does not establish rights to bundled content.
- Keep TypeScript strict, validate unknown data, and use concrete types instead of any.
- Run the check script and relevant platform exports. Persistence changes need failure-and-retry coverage. Record native device tests separately from JavaScript exports.
- Before changing the library schema, add a migration and existing-data tests. See docs/architecture.md.
