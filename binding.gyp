{
  "targets": [
    {
      "target_name": "nodeSocket",
      "sources": [
        "src/addon.cpp",
        "src/runtime.cpp",
        "src/actor.cpp",
        "src/socket_manager.cpp"
      ],
      "include_dirs": [
        "<!@(node -p \"require('node-addon-api').include\")"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "cflags!": [ "-fno-exceptions" ],
      "cflags_cc!": [ "-fno-exceptions" ],
      "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ]
    }
  ]
}