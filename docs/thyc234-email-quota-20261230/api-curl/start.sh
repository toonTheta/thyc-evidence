#!/bin/sh
/forwarder -listen 127.0.0.1:18091 -target host.docker.internal:29191 &
/forwarder -listen 127.0.0.1:18092 -target host.docker.internal:29192 &
exec /registration-api
