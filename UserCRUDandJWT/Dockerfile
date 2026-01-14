FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /app

COPY UserCRUDandJWT/*.csproj ./UserCRUDandJWT/
RUN dotnet restore ./UserCRUDandJWT/UserCRUDandJWT.csproj

COPY UserCRUDandJWT/. ./UserCRUDandJWT/
WORKDIR /app/UserCRUDandJWT
RUN dotnet publish -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
EXPOSE 8080

COPY --from=build /out .

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "UserCRUDandJWT.dll"]
