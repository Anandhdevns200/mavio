# MAVIO development instructions

- Keep the Angular workspace in `Client/mavio-web` and the .NET solution in `Server`. Each must build independently.
- Keep Domain independent. Application depends on Domain, Infrastructure implements Application contracts, and API owns HTTP and dependency injection.
- Keep controllers thin. Return DTOs rather than database entities and pass cancellation tokens through asynchronous operations.
- Retain the approved public design when importing the existing website. Use standalone Angular components and feature routes.
- Keep secrets out of source control. Run the relevant build and available tests before reporting results.
