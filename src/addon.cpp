#include <napi.h>
#include "runtime.h"

Napi::Object InitAll(Napi::Env env, Napi::Object exports) {
    return Runtime::Init(env, exports);
}

NODE_API_MODULE(nodeSocket, InitAll)