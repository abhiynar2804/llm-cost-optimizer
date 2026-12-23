# Metrics

## North Star
**Qualified reports saved per week:** reports saved with an email that show at least $1,000 a month in savings.

It combines both goals. The user found the result worth keeping, and Meterline found a company large enough to sell to. Daily active users would be misleading, because most people need this only a few times a year.

## Input metrics
1. **Analysis completion rate:** completed results ÷ visitors. Starting target: 30%.
2. **Save rate:** saved reports ÷ completed results. Starting target: 20%.
3. **Qualified share:** reports with at least $1,000 a month in savings ÷ saved reports. Starting target: 15%.

The weekly North Star is roughly visitors × completion × save rate × qualified share.

## Guardrails
- AI intake failures and fallbacks to the manual form
- Daily AI spend against the $5 cap
- Report emails that fail to send

## What to instrument first
Product analytics events are not built yet. I would add them in this order:

1. `analyzer_opened`
2. `intake_submitted`, with success or failure
3. `results_viewed`, with a savings band rather than exact figures
4. `report_saved`
5. `call_requested`
6. `report_viewed`, for public report pages

Events should never contain email addresses, company names or the text a user typed.

## What would change direction
After 200 completed analyses:

- **Save rate below 5%:** users don't find the result trustworthy or worth keeping. I would show the calculation for each line and offer a way to test a recommendation on real prompts.
- **Qualified share below 10%:** the audience is too small for Meterline's sales model. I would move acquisition towards companies with higher spend.
- **Completion below 15%:** the input is too much work. I would prioritise CSV usage import.

These thresholds are starting guesses and should be revised once there is real traffic.
