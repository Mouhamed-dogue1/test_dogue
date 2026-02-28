FROM alpine:latest

ARG PB_VERSION=0.35.1

RUN apk add --no-cache \
    unzip \
    ca-certificates

# download and unzip PocketBase
ADD https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip /tmp/pb.zip
RUN unzip /tmp/pb.zip -d /pb/

# Create data directory with proper permissions
RUN mkdir -p /pb/pb_data /pb/pb_migrations && chmod 755 /pb/pb_data

# copy the local pb_migrations and pb_data
COPY pocketbase/pb_migrations /pb/pb_migrations
COPY pocketbase/pb_data /pb/pb_data

EXPOSE 8090

# start PocketBase with proper data persistence
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8090", "--dir=/pb/pb_data"]