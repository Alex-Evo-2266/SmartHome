import {useCallback, useRef} from 'react'

import {ISocketData} from '../model/webSocket';

export interface MessageCallback {
  messageType: string; // Тип сообщения
  callback: (data: unknown) => void; // Функция callback, которая принимает любые данные
}

export const useSocket = (callbacks: MessageCallback[] = []) =>{
  const socket = useRef<WebSocket | null>(null);
  const timerId = useRef<number | undefined>(undefined);

  const connectSocket = useCallback(()=>{
    try{
      const protocol = window.location.protocol === "https:" ? "wss" : "ws";
      // const path = `${protocol}://${import.meta.env.VITE_HOST}/ws/base`
      const path = `${protocol}://${window.location.host}/ws/base`
      console.log(path)
      socket.current = new WebSocket(path)
    }catch(e){
      console.error(e)
      setTimeout(connectSocket,500)
    }
  },[])

  const closeSocket = useCallback(()=>{
    window.clearInterval(timerId.current);
    timerId.current = undefined;

    if(socket.current) {
      socket.current.onclose = null;
      socket.current.close();
      socket.current = null;
    }
  },[])

  const listenSocket = useCallback(()=>{
    connectSocket()
    if(!socket.current) 
      return;
    socket.current.onopen = ()=>
    {
      console.log("socket connect socket");
      window.clearInterval(timerId.current);
      if(!socket.current) return;
      socket.current.onmessage = function(e) {
        const data: ISocketData = JSON.parse(e.data);
        for(const collback of callbacks){
          if(collback.messageType === data.type)
          {
            collback.callback(data.data)
          }
        }
      }
      socket.current.onerror = () => {
        socket.current?.close()
      }
      socket.current.onclose = () => {
        console.log("socket desconnect");
        timerId.current = window.setInterval(() => {
          listenSocket();
        }, 10000);
      };
    }
  },[connectSocket, callbacks])

  return{
    listenSocket,
    connectSocket,
    closeSocket
  }
  
}
