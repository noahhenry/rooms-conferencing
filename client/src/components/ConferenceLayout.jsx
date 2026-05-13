import { useState, useEffect, useRef } from 'react';
import {
  CarouselLayout,
  ControlBar,
  FocusLayout,
  FocusLayoutContainer,
  GridLayout,
  LayoutContextProvider,
  ParticipantTile,
  ConnectionStateToast,
  useCreateLayoutContext,
  usePinnedTracks,
  useTracks,
  useParticipants,
  useLocalParticipant,
  useChat,
} from '@livekit/components-react';
import { isEqualTrackRef, isTrackReference } from '@livekit/components-core';
import { RoomEvent, Track } from 'livekit-client';
import RoomChat from './RoomChat';

function parseMetadata(raw) {
  try {
    return JSON.parse(raw ?? '{}');
  } catch {
    return {};
  }
}

export default function ConferenceLayout({ isHost }) {
  const [widgetState, setWidgetState] = useState({ showChat: false, unreadMessages: 0 });
  const [unreadCount, setUnreadCount] = useState(0);
  const prevMessageCountRef = useRef(0);
  const lastAutoFocusedScreenShareTrack = useRef(null);
  const layoutContext = useCreateLayoutContext();

  const { chatMessages, send, isSending } = useChat();

  useEffect(() => {
    if (!widgetState.showChat && chatMessages.length > prevMessageCountRef.current) {
      setUnreadCount(c => c + (chatMessages.length - prevMessageCountRef.current));
    }
    prevMessageCountRef.current = chatMessages.length;
  }, [chatMessages.length, widgetState.showChat]);

  useEffect(() => {
    if (widgetState.showChat) setUnreadCount(0);
  }, [widgetState.showChat]);

  function toggleChat() {
    layoutContext.widget.dispatch?.({ msg: 'toggle_chat' });
  }

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  );

  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();

  const screenShareTracks = tracks
    .filter(isTrackReference)
    .filter((track) => track.publication.source === Track.Source.ScreenShare);

  const focusTrack = usePinnedTracks(layoutContext)?.[0];
  const carouselTracks = tracks.filter((track) => !isEqualTrackRef(track, focusTrack));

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

  const hostPresent =
    isHost ||
    parseMetadata(localParticipant?.metadata).isHost ||
    participants.some((p) => parseMetadata(p.metadata).isHost);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'rgb(2 6 23)' }}>
      <LayoutContextProvider value={layoutContext} onWidgetChange={setWidgetState}>

        {/* Content row: video + chat side-by-side */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0, position: 'relative' }}>
          <div className="lk-video-conference-inner">
            {!focusTrack ? (
              <div className="lk-grid-layout-wrapper">
                <GridLayout tracks={tracks}>
                  <ParticipantTile />
                </GridLayout>
              </div>
            ) : (
              <div className="lk-focus-layout-wrapper">
                <FocusLayoutContainer>
                  <CarouselLayout tracks={carouselTracks}>
                    <ParticipantTile />
                  </CarouselLayout>
                  {focusTrack && <FocusLayout trackRef={focusTrack} />}
                </FocusLayoutContainer>
              </div>
            )}
          </div>

          {widgetState.showChat && (
            <RoomChat
              chatMessages={chatMessages}
              send={send}
              isSending={isSending}
              onClose={toggleChat}
            />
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

        {/* Controls bar — fixed to bottom of conference area */}
        <div className="rooms-controls-bar">
          <ControlBar controls={{ chat: false }} />
          <button
            onClick={toggleChat}
            className={`rooms-chat-toggle${widgetState.showChat ? ' rooms-chat-toggle--active' : ''}`}
            title="Toggle chat"
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {unreadCount > 0 && (
              <span className="rooms-chat-toggle__badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
        </div>

        <ConnectionStateToast />
      </LayoutContextProvider>
    </div>
  );
}
