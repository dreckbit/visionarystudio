# Delta for Launches

## ADDED Requirements

### Requirement: Provider selectors in launch top card

The top card of the launch view MUST display the AI text-provider selector and the AI image-provider selector within the existing control row. The selectors MUST reuse the application's standard dropdown component. Existing search, status, and ad-account controls MUST remain functional and visually unaffected.

#### Scenario: Selectors appear in the top card

- GIVEN the user is on the launches tab
- WHEN the top card renders
- THEN both the text/planning AI selector and the image AI selector are visible
- AND the existing filters continue to work

#### Scenario: Selectors do not affect launch stage mapping

- GIVEN the user has changed providers via the selectors
- WHEN AI generation runs for a launch stage
- THEN stage item mapping, title protection, and repeat-generation behavior remain unchanged
