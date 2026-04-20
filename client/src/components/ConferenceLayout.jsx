import { useState, useEffect, useRef } from 'react';
import {
  CarouselLayout,
  Chat,
  ConnectionStateToast,
  ControlBar,
  FocusLayout,
  FocusLayoutContainer,
  GridLayout,
  LayoutContextProvider,
  ParticipantTile,
  useCreateLayoutContext,
  usePinnedTracks,
  useTracks,
  useParticipants,
  useSpeakingParticipants,
  useLocalParticipant,
} from '@livekit/components-react';
import { isEqualTrackRef, isTrackReference } from '@livekit/components-core';
import { RoomEvent, Track } from 'livekit-client';

function parseMetadata(raw) {
  try {
    return JSON.parse(raw ?? '{}');
  } catch {
    return {};
  }
}

export default function ConferenceLayout({ isHost }) {
  const [widgetState, setWidgetState] = useState({ showChat: false, unreadMessages: 0 });
  const lastAutoFocusedScreenShareTrack = useRef(null);
  const layoutContext = useCreateLayoutContext();

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  );

  const participants = useParticipants();
  const speakingParticipants = useSpeakingParticipants();
  const { localParticipant } = useLocalParticipant();

  const screenShareTracks = tracks
    .filter(isTrackReference)
    .filter((track) => track.publication.source === Track.Source.ScreenShare);

  const focusTrack = usePinnedTracks(layoutContext)?.[0];
  const carouselTracks = tracks.filter((track) => !isEqualTrackRef(track, focusTrack));

  // Auto-pin screen shares (presenter mode)
  useEffect(() => {
    if (
      screenShareTracks.some((track) => track.publication.isSubscribed) &&
      lastAutoFocusedScreenShareTrack.current === null
    ) {
      layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: screenShareTracks[0] });
      lastAutoFocusedScreenShareTrack.current = screenShareTracks[0];
    } else if (
      lastAutoFocusedScreenShareTrack.current &&
      !screenShareTracks.some(
        (track) =>
          track.publication.trackSid ===
          lastAutoFocusedScreenShareTrack.current?.publication?.trackSid,
      )
    ) {
      layoutContext.pin.dispatch?.({ msg: 'clear_pin' });
      lastAutoFocusedScreenShareTrack.current = null;
    }
    if (focusTrack && !isTrackReference(focusTrack)) {
      const updatedFocusTrack = tracks.find(
        (tr) =>
          tr.participant.identity === focusTrack.participant.identity &&
          tr.source === focusTrack.source,
      );
      if (updatedFocusTrack !== focusTrack && isTrackReference(updatedFocusTrack)) {
        layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: updatedFocusTrack });
      }
    }
  }, [
    screenShareTracks
      .map((ref) => `${ref.publication.trackSid}_${ref.publication.isSubscribed}`)
      .join(),
    focusTrack?.publication?.trackSid,
    tracks,
  ]);

  // Dominant speaker auto-pin (when no screen share and 3+ participants)
  const dominantSpeaker = speakingParticipants[0];
  useEffect(() => {
    if (screenShareTracks.length > 0) return;
    if (participants.length < 3) return;
    if (!dominantSpeaker) return;

    const dominantTrack = tracks.find(
      (tr) =>
        isTrackReference(tr) &&
        tr.participant.identity === dominantSpeaker.identity &&
        tr.source === Track.Source.Camera,
    );
    if (dominantTrack && isTrackReference(dominantTrack)) {
      layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: dominantTrack });
    }
  }, [dominantSpeaker?.identity, screenShareTracks.length, participants.length]);

  // Waiting for host detection
  const hostPresent =
    isHost ||
    participants.some((p) => parseMetadata(p.metadata).isHost) ||
    parseMetadata(localParticipant?.metadata).isHost;

  return (
    <div className="lk-video-conference" style={{ height: '100%' }}>
      <LayoutContextProvider value={layoutContext} onWidgetChange={(s) => setWidgetState(s)}>
        <div className="lk-video-conference-inner">
          <div className="lk-grid-layout-wrapper" style={{ position: 'relative' }}>
            {!focusTrack ? (
              <GridLayout tracks={tracks}>
                <ParticipantTile />
              </GridLayout>
            ) : (
              <div className="lk-focus-layout-wrapper" style={{ position: 'absolute', inset: 0 }}>
                <FocusLayoutContainer>
                  <CarouselLayout tracks={carouselTracks}>
                    <ParticipantTile />
                  </CarouselLayout>
                  {focusTrack && <FocusLayout trackRef={focusTrack} />}
                </FocusLayoutContainer>
              </div>
            )}

            {!hostPresent && (
              <div className="rooms-waiting-overlay">
                <div className="rooms-waiting-overlay__inner">
                  <div className="rooms-waiting-overlay__spinner" />
                  <p className="rooms-waiting-overlay__title">Waiting for host to join…</p>
                  <p className="rooms-waiting-overlay__sub">The session will begin when the host joins</p>
                </div>
              </div>
            )}
          </div>

          <ControlBar controls={{ chat: true }} />
        </div>

        <Chat style={{ display: widgetState.showChat ? 'grid' : 'none' }} />
      </LayoutContextProvider>

      <ConnectionStateToast />
    </div>
  );
}
