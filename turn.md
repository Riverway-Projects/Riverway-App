TURN/STUN Server
```
13.234.20.199
```

Config
```
/etc/turnserver.conf
```

Check logs using
```
tail -n 1000 -f /var/log/syslog
```

Certificates
```
/etc/letsencrypt/renewal-hooks/deploy
/etc/coturn/certs
```

We have created `/coturn/certs/` directory under `/etc`