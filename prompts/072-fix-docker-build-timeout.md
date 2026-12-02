first i got this when wanted to fire up the project: gaborkoji@barebone:~/Documents/Coding/Sonrisahw/sonrisa-gaborkoji-project$ docker compose up --build
[+] Building 135.4s (17/26)                                                                                                        
 => [internal] load local bake definitions                                                                                   
 => => reading from stdin 1.15kB                                                                                             
 => [web internal] load build definition from Dockerfile.web                                                                 
 => => transferring dockerfile: 614B                                                                                         
 => [api internal] load build definition from Dockerfile.api                                                                 
 => => transferring dockerfile: 660B                                                                                          
 => [api  5/11] COPY apps/api/package*.json apps/                                                                             
 => ERROR [api  6/11] RUN npm config set fetch-retries 5 && npm config set fetch-retry-factor 2 && npm config set fetch-retry-mintimeout 1000 && npm config set fetch-retry-maxtimeout 120000 && npm ci --prefer-offline --no-audit --fund=false:
 npm error code ETIMEDOUT
 npm error network request to https://registry.npmjs.org/vary/-/vary-1.1.2.tgz failed
 fix this issue
