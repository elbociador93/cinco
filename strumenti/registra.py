# Registra la voce che chiama le carte (donna, italiano: if_sara 80% e af_bella 20%, Kokoro-82M), la stessa di Tombolata.
# Uso: python3 strumenti/registra.py <cartella con kokoro-v1.0.onnx e voices-v1.0.bin> [solo queste frasi]
import sys, subprocess, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
d = sys.argv[1]; out = os.path.dirname(os.path.abspath(__file__)) + '/../public/voce'
V = ['Asso', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Fante', 'Cavallo', 'Re']; S = ['denari', 'coppe', 'spade', 'bastoni']
T = {f'c{s * 10 + v + 1}': f'{V[v]} di {S[s]}!' for s in range(4) for v in range(10)}
T.update(via='Si comincia! Buona fortuna a tutti.', centro='Centro!', angoli='Angoli!', rombo='Rombo!', poker='Pòker!', cinco='Cinco! Cinco!', ultima='Ultima mano! Si vincono tutti i premi.', pausa='Un momento, siamo in pausa.')
k = Kokoro(d + '/kokoro-v1.0.onnx', d + '/voices-v1.0.bin')
voce = k.get_voice_style('if_sara') * .8 + k.get_voice_style('af_bella') * .2; P = .93
solo = sys.argv[2:]
for key, t in T.items():
    if solo and key not in solo: continue
    s, sr = k.create(t, voice=voce, speed=.88, lang='it')
    on = np.where(np.abs(s) > .01)[0]; s = s[max(0, on[0] - sr // 30): on[-1] + sr // 9]
    sf.write('/tmp/v.wav', s / np.abs(s).max() * .8, sr)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/v.wav', '-af', f'asetrate={int(sr * P)},aresample=44100,atempo={1 / P},highpass=f=70,bass=g=2.5:f=180,treble=g=-1:f=8000,acompressor=threshold=-20dB:ratio=2.5,apad=whole_dur=0.6,volume=2.2,alimiter=limit=0.9', '-ar', '44100', '-ac', '1', '-b:a', '64k', f'{out}/{key}.mp3'], check=True)
print(len(T), 'frasi')
