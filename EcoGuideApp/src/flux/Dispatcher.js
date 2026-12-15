// Dispatcher do Flux: recebe ações dos action creators e entrega-as
// a todas as stores registadas. É o único canal de entrada de ações,
// o que torna o fluxo de dados unidirecional e fácil de seguir.
//
// Implementação funcional (factory + closure), sem classes, tal como
// o resto da aplicação.
export function createDispatcher() {
  const callbacks = new Map();
  let lastId = 1;

  function register(callback) {
    const id = `ID_${lastId}`;
    lastId += 1;
    callbacks.set(id, callback);
    return id;
  }

  function unregister(id) {
    callbacks.delete(id);
  }

  function dispatch(action) {
    if (!action || !action.type) {
      throw new Error('Flux Dispatcher: action precisa de um "type".');
    }

    for (const callback of callbacks.values()) {
      callback(action);
    }
  }

  return { register, unregister, dispatch };
}

// Instância única partilhada por toda a aplicação.
export const Dispatcher = createDispatcher();
