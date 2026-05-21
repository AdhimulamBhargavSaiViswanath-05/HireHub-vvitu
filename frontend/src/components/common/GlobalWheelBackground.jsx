const GlobalWheelBackground = () => {
  return (
    <>
      <div className="wheel-container">

        {/* Rotating Wheel */}
        <img
          src="/wheel/VVIT.png"
          alt="wheel"
          className="outer-wheel"
        />

        {/* Center Logo */}
        <img
          src="/wheel/wheel_center.png"
          alt="center"
          className="center-wheel"
        />

      </div>

      <style>
        {`
          .wheel-container{
    position: fixed;
    bottom: -100px;
    right: -112px;

    width: 543px;
    height: 543px;

    pointer-events: none;
    z-index: 5;
}

          .outer-wheel{
            width: 100%;
            height: 100%;

            object-fit: contain;

            opacity: 0.21;

            animation: rotateWheel 80s linear infinite;
          }

          .center-wheel{
            position: absolute;

            width: 185.9px;
            height: 185.9px;

            top: 50%;
            left: 50%;

            transform: translate(-50%, -50%);

            opacity: 0.21;

            object-fit: contain;
          }

          @keyframes rotateWheel{
            from{
              transform: rotate(0deg);
            }

            to{
              transform: rotate(360deg);
            }
          }

          @media(max-width:768px){

            .wheel-container{
              width: 320px;
              height: 320px;

              bottom: -80px;
              right: -80px;
            }

            .center-wheel{
              width: 90px;
              height: 90px;
            }
          }
        `}
      </style>
    </>
  );
};

export default GlobalWheelBackground;