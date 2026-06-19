import reactLogo from "./assets/react.svg";
import viteLogo from "./assets/vite.svg";
import heroImg from "./assets/hero.png";
//import './App.css'
// App.tsx
import React, { useCallback, useEffect, useState } from "react";
//import "./App.css";
import "./index.css";
import {
  ChatRoomProvider,
  useChatConnection,
  useMessages,
  usePresence,
  usePresenceListener,
  useRoom,
  useRoomReactions,
  useTyping,
} from "@ably/chat/react";
import {
  type ChatMessageEvent,
  type Message,
  ChatMessageEventType,
  type RoomReaction,
} from "@ably/chat";
// App.tsx
// This component will display the current connection status
function ConnectionStatus() {
  // Hook to get the current connection status
  const { currentStatus } = useChatConnection();
  return (
    <div className="p-4 text-center h-full border-gray-300 bg-gray-100">
      <h2 className="text-lg font-semibold text-blue-500">
        Ably Chat Connection
      </h2>
      <p className="mt-2">Connection: {currentStatus}!</p>
    </div>
  );
}
// App.tsx
function App() {
  // Wrap your Room component with the ChatRoomProvider:
  return (
    <ChatRoomProvider
      name="my-first-room" // The room name you want to create or join
    >
      <div className="flex flex-col w-[900px] h-full border-1 border-blue-500 rounded-lg overflow-hidden mx-auto font-sans">
        <div className="flex flex-row w-full border-1 border-blue-500 rounded-lg overflow-hidden mx-auto font-sans">
          <div className="flex-1 border-1 border-blue-500">
            <ConnectionStatus />
          </div>
          <div className="flex-1 border-1 border-blue-500">
            <RoomStatus />
          </div>
        </div>
        <div className="flex flex-1 flex-row justify-evenly">
          <div className="flex flex-col w-1/2 border-1 border-blue-500 rounded-lg overflow-hidden mx-auto font-sans">
            <div className="flex-1 border-1 border-blue-500 overflow-y-auto">
              <PresenceStatus />
            </div>
            <div className="flex-1 border-1 min-h-[100px] max-h-[100px] border-blue-500">
              {/* Your ReactionComponent component should go here */}
              <ReactionComponent />
            </div>
          </div>
          <div className="flex flex-col bg-white w-1/2 border-1 border-blue-500 rounded-lg overflow-hidden mx-auto font-sans">
            <ChatBox />
          </div>
        </div>
      </div>
    </ChatRoomProvider>
  );
}

function ChatBox() {
  const [inputValue, setInputValue] = useState("");
  // State to hold the messages
  const [messages, setMessages] = useState<Message[]>([]);

  // App.tsx - Replace the useMessages hook with the following:
  const { sendMessage, updateMessage, historyBeforeSubscribe } = useMessages({
    listener: (event: ChatMessageEvent) => {
      const message = event.message;
      switch (event.type) {
        case ChatMessageEventType.Created: {
          // Add the new message to the list
          setMessages((prevMessages) => [...prevMessages, event.message]);
          break;
        }
        case ChatMessageEventType.Updated: {
          setMessages((prevMessages) => {
            // Find the index of the message to update
            const index = prevMessages.findIndex(
              (other) => other.serial === message.serial,
            );
            // If the message is not found, return the previous messages
            if (index === -1) {
              return prevMessages;
            }

            // The updated message is already in event.message, so we use that directly
            const updatedArray = prevMessages.slice();
            updatedArray[index] = message;
            return updatedArray;
          });
          break;
        }
        default: {
          console.error("Unhandled event", event);
        }
      }
    },
  });
  useEffect(() => {
    async function loadHistory() {
      try {
        if (!historyBeforeSubscribe) {
          // The room is not ready yet
          return;
        }
        // Retrieve the last 10 messages
        const history = await historyBeforeSubscribe({ limit: 10 });
        // Set the messages in the state
        setMessages(history.items);
      } catch (error) {
        console.error("Error loading message history:", error);
      }
    }
    loadHistory();
  }, [historyBeforeSubscribe]);
  const onUpdateMessage = useCallback(
    (message: Message) => {
      const newText = prompt("Enter new text");
      if (!newText) {
        return;
      }
      updateMessage(message.serial, {
        text: newText,
        metadata: message.metadata,
        headers: message.headers,
      }).catch((error: unknown) => {
        console.warn("Failed to update message", error);
      });
    },
    [updateMessage],
  );

  // Function to handle sending messages
  const { currentlyTyping, keystroke, stop } = useTyping();

  const handleSend = () => {
    if (!inputValue.trim()) return;
    sendMessage({ text: inputValue.trim() }).catch((err) =>
      console.error("Error sending message", err),
    );
    setInputValue("");
    stop().catch((err) => console.error("Error stopping typing", err));
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    if (newValue.trim().length > 0) {
      // If the input value is not empty, start typing
      keystroke().catch((err) => console.error("Error starting typing", err));
    } else {
      // If the input is cleared, stop typing
      stop().catch((err) => console.error("Error stopping typing", err));
    }
  };

  // App.tsx - ChatBox component
  return (
    <div className="flex flex-col w-full h-[600px] item-left border-1 border-blue-500 rounded-lg overflow-hidden mx-auto font-sans">
      <div className="flex-1 p-4 overflow-y-auto space-y-2">
        {messages.map((msg: Message, idx: number) => {
          const isMine = msg.clientId === "my-first-client";
          return (
            <div
              key={idx}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              onClick={() => onUpdateMessage(msg)}
            >
              {/* message update handling */}
              <div
                className={`max-w-[60%] rounded-2xl px-3 py-2 shadow-sm ${
                  isMine
                    ? "bg-green-200 text-gray-800 rounded-br-none"
                    : "bg-blue-50 text-gray-800 rounded-bl-none"
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}
      </div>
      <div
        className="flex flex-col border-t border-gray-300 bg-gray-100"
        style={{ minHeight: "100px", maxHeight: "100px" }}
      >
        {/* Typing indicator */}
        <div className="h-6 px-2 pt-2">
          {currentlyTyping.size > 0 && (
            <p className="text-sm text-gray-700 overflow-hidden">
              {Array.from(currentlyTyping).join(", ")}{" "}
              {currentlyTyping.size > 1 ? "are" : "is"} typing...
            </p>
          )}
        </div>
        {/* Text input & message sending */}
        <div className="flex items-center px-2 mt-auto mb-2">
          <input
            type="text"
            placeholder="Type something..."
            className="flex-1 p-2 border border-gray-400 rounded outline-none bg-white"
            value={inputValue}
            onChange={handleChange}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSend();
              }
            }}
          />
          <button
            className="bg-blue-500 text-white px-4 ml-2 h-10 flex items-center justify-center rounded hover:bg-blue-600 transition-colors"
            onClick={handleSend}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
// App.tsx
function PresenceStatus() {
  // The usePresence hook enters the current client into the room presence
  usePresence();
  // The usePresenceListener hook subscribes to presence updates for the room
  const { presenceData } = usePresenceListener();
  return (
    <div className="flex flex-col border-b border-gray-300 bg-white w-full h-full px-4 py-2">
      <strong className="text-green-700 mr-4 text-center border-b border-gray-900">
        Online: {presenceData.length}
      </strong>
      <div className="flex-1 flex-col flex flex-nowrap items-start gap-4 overflow-x-auto">
        {presenceData.map((member, idx) => (
          <div key={idx} className="flex items-center gap-1">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
            <span className="text-gray-800">{member.clientId}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// App.tsx
function RoomStatus() {
  // This component will display the current room status
  const [currentRoomStatus, setCurrentRoomStatus] = useState("");
  const { roomName } = useRoom({
    onStatusChange: (status) => {
      setCurrentRoomStatus(status.current); // Update the room status
    },
  });
  return (
    <div className="p-4 text-center h-full border-gray-300 bg-gray-100">
      <h2 className="text-lg font-semibold text-blue-500">Room Status</h2>
      <p className="mt-2">
        Status: {currentRoomStatus}
        <br />
        Room: {roomName}
      </p>
    </div>
  );
}
// App.tsx
function ReactionComponent() {
  const reactions = ["👍", "❤️", "💥", "🚀", "👎", "💔"];
  const [roomReactions, setRoomReactions] = useState<RoomReaction[]>([]);
  const { sendRoomReaction } = useRoomReactions({
    listener: (reactionEvent) => {
      setRoomReactions([...roomReactions, reactionEvent.reaction]);
    },
  });

  return (
    <div>
      {/* Reactions buttons */}
      <div className="flex justify-evenly items-center px-4 py-2 border-t border-gray-300 bg-white mx-auto">
        {reactions.map((reaction) => (
          <button
            key={reaction}
            onClick={() =>
              sendRoomReaction({ name: reaction }).catch((err) =>
                console.error("Error sending reaction", err),
              )
            }
            className="text-xl p-1 border border-blue-500 rounded hover:bg-blue-100 text-blue-500 transition-colors"
          >
            {reaction}
          </button>
        ))}
      </div>

      {/* Received reactions */}
      <div className="flex gap-2 px-2 py-2 border-t border-gray-300 mx-auto">
        <span>Received reactions:</span>
        <div className="flex-1 flex items-center max-h-[24px] gap-1 overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-gray-300">
          {roomReactions.map((r, idx) => (
            <span
              key={idx}
              className="px-2 py-1 bg-white rounded text-blue-600"
            >
              {r.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
