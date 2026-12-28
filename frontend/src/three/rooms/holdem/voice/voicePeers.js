export function createVoicePeers({ iceServers, localId, send, getTrack, onTrack, onRemove, onFailure }) {
  const peers = new Map();

  function add(id) {
    const pc = new RTCPeerConnection({ iceServers });
    // 소켓 ID 순서로 제안자를 한 명만 정해 두 브라우저가 동시에 offer를 보내지 않게 합니다.
    const initiator = localId < id;
    const peer = { pc, candidates: [], pending: Promise.resolve(), retry: 0, timer: null };
    peers.set(id, peer);

    function queue(task) {
      peer.pending = peer.pending.then(() => {
        if (peers.get(id) === peer) return task();
      }).catch(() => {
        if (peers.get(id) === peer) onFailure();
      });
    }

    async function offer(restart = false) {
      if (pc.signalingState !== 'stable') return;
      await pc.setLocalDescription(await pc.createOffer({ iceRestart: restart }));
      if (peers.get(id) === peer) send(id, { description: pc.localDescription.toJSON() });
    }

    peer.receive = message => queue(async () => {
      if (message.description) {
        const type = message.description.type;
        if (type !== (initiator ? 'answer' : 'offer')) return;
        await pc.setRemoteDescription(message.description);
        for (const candidate of peer.candidates.splice(0)) await pc.addIceCandidate(candidate);
        if (type === 'offer') {
          const audio = pc.getTransceivers().find(t => t.receiver.track.kind === 'audio');
          if (!audio) throw new Error('Missing audio transceiver');
          // 응답도 양방향으로 협상해야 나중에 마이크를 켜도 상대에게 송출됩니다.
          audio.direction = 'sendrecv';
          peer.sender = audio.sender;
          await peer.sender.replaceTrack(getTrack());
          await pc.setLocalDescription(await pc.createAnswer());
          if (peers.get(id) === peer) send(id, { description: pc.localDescription.toJSON() });
        }
      } else if (message.candidate) {
        if (pc.remoteDescription) await pc.addIceCandidate(message.candidate);
        else if (peer.candidates.length < 64) peer.candidates.push(message.candidate);
      }
    });

    pc.onicecandidate = event => {
      if (event.candidate && peers.get(id) === peer) send(id, { candidate: event.candidate.toJSON() });
    };
    pc.ontrack = event => {
      if (event.track.kind === 'audio' && peers.get(id) === peer) onTrack(id, event.track);
    };
    pc.onconnectionstatechange = () => {
      clearTimeout(peer.timer);
      if (pc.connectionState === 'connected') peer.retry = 0;
      if (!['disconnected', 'failed'].includes(pc.connectionState)) return;
      peer.timer = setTimeout(() => {
        if (peers.get(id) !== peer) return;
        if (initiator && peer.retry++ === 0 && pc.signalingState === 'stable') {
          queue(() => offer(true));
          peer.timer = setTimeout(() => {
            if (peers.get(id) === peer && pc.connectionState !== 'connected') onFailure();
          }, 12000);
        } else if (pc.connectionState === 'failed' || initiator) onFailure();
      }, 5000);
    };

    if (initiator) {
      // 마이크가 꺼져 있어도 수신할 수 있는 오디오 자리부터 협상합니다.
      peer.sender = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
      queue(async () => {
        await peer.sender.replaceTrack(getTrack());
        await offer();
      });
    }
    return peer;
  }

  function remove(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    clearTimeout(peer.timer);
    peer.pc.onicecandidate = null;
    peer.pc.ontrack = null;
    peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    onRemove(id);
  }

  return {
    update(ids) {
      for (const id of peers.keys()) if (!ids.has(id)) remove(id);
      for (const id of ids) if (!peers.has(id)) add(id);
    },
    receive(message) { peers.get(message.from)?.receive(message); },
    replaceTrack(track) {
      for (const { sender } of peers.values()) {
        sender?.replaceTrack(track).catch(() => { if (track?.readyState === 'live') onFailure(); });
      }
    },
    close() { for (const id of peers.keys()) remove(id); },
  };
}
