FROM debian:trixie-slim
COPY registration-api-linux-amd64 /registration-api
COPY tcp-forwarder-linux-amd64 /forwarder
COPY certs/ca.pem /tmp/ca.pem
COPY start.sh /start.sh
RUN chmod +x /registration-api /forwarder /start.sh
ENTRYPOINT ["sh","/start.sh"]
