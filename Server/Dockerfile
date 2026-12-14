FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /server
COPY src/ src/
RUN dotnet publish src/Mavio.API/Mavio.API.csproj -c Release -o /publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0.16 AS runtime
WORKDIR /app
COPY --from=build /publish/ .
RUN mkdir /keys && chown app /keys
ENV ASPNETCORE_HTTP_PORTS=8080
ENV Mavio__DataProtectionDirectory=/keys
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "Mavio.API.dll"]
