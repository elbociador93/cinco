# Cinco

Il gioco delle cinque combinazioni con le carte napoletane, dal telefono e senza account. Ci sono 10 cartelle da 25 carte in tutto, da dividersi al tavolo; i soldi si dividono in cinque bicchieri: centro, angoli, rombo, poker e cinco. Il Cinco chiude la partita; i bicchieri non vinti si sommano alla successiva. Nell'ultima mano, dichiarata da chi guida, si gioca finché sono vinti tutti. Una TV con internet apre `/tv` e fa da mazziere con la voce. Il gioco tiene i conti, non muove denaro.

- `gioco.js`: stanze, cartelle, carte girate, premi, conti (in memoria)
- `server.js`: server Node senza dipendenze
- `public/carte.js`: carte e combinazioni, usato da server e schermate
- `public/`: schermate, immagine delle carte, voce registrata
- `test.js`: partite simulate (`npm test`)
- `strumenti/`: montaggio del mazzo e registrazione della voce (servono solo per cambiarle)

Avvio in locale: `node server.js`, poi http://localhost:3000

Crediti: carte napoletane di pubblico dominio (Wikimedia Commons, categoria Naples deck), senza il marchio del produttore. Voce: Kokoro-82M (Apache 2.0). Caratteri Caprasimo e Figtree (OFL). QR: Kazuhiko Arase (MIT).
